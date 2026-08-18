/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { promisify } from 'util'
import { exec as _exec } from 'child_process'
import { IVoidSCMService, VoidGitCheckpoint } from '../common/voidSCMTypes.js'

interface NumStat {
	file: string
	added: number
	removed: number
}

const exec = promisify(_exec)

//8000 and 10 were chosen after some experimentation on small-to-moderately sized changes
const MAX_DIFF_LENGTH = 8000
const MAX_DIFF_FILES = 10

const git = async (command: string, path: string): Promise<string> => {
	const { stdout, stderr } = await exec(`${command}`, { cwd: path })
	if (stderr) {
		throw new Error(stderr)
	}
	return stdout.trim()
}

const getNumStat = async (path: string, useStagedChanges: boolean): Promise<NumStat[]> => {
	const staged = useStagedChanges ? '--staged' : ''
	const output = await git(`git diff --numstat ${staged}`, path)
	return output
		.split('\n')
		.map((line) => {
			const [added, removed, file] = line.split('\t')
			return {
				file,
				added: parseInt(added, 10) || 0,
				removed: parseInt(removed, 10) || 0,
			}
		})
}

const getSampledDiff = async (file: string, path: string, useStagedChanges: boolean): Promise<string> => {
	const staged = useStagedChanges ? '--staged' : ''
	const diff = await git(`git diff --unified=0 --no-color ${staged} -- "${file}"`, path)
	return diff.slice(0, MAX_DIFF_LENGTH)
}

const hasStagedChanges = async (path: string): Promise<boolean> => {
	const output = await git('git diff --staged --name-only', path)
	return output.length > 0
}

const gitAllowStderr = async (command: string, path: string): Promise<string> => {
	const { stdout, stderr } = await exec(`${command}`, { cwd: path })
	return [stdout, stderr].filter(Boolean).join('\n').trim()
}

const isSafeGitRef = (ref: string) => {
	return /^[0-9a-f]{7,40}$/i.test(ref) || /^stash@\{\d+\}$/.test(ref)
}

export class VoidSCMService implements IVoidSCMService {
	readonly _serviceBrand: undefined

	async gitStat(path: string): Promise<string> {
		const useStagedChanges = await hasStagedChanges(path)
		const staged = useStagedChanges ? '--staged' : ''
		return git(`git diff --stat ${staged}`, path)
	}

	async gitSampledDiffs(path: string): Promise<string> {
		const useStagedChanges = await hasStagedChanges(path)
		const numStatList = await getNumStat(path, useStagedChanges)
		const topFiles = numStatList
			.sort((a, b) => (b.added + b.removed) - (a.added + a.removed))
			.slice(0, MAX_DIFF_FILES)
		const diffs = await Promise.all(topFiles.map(async ({ file }) => ({ file, diff: await getSampledDiff(file, path, useStagedChanges) })))
		return diffs.map(({ file, diff }) => `==== ${file} ====\n${diff}`).join('\n\n')
	}

	gitBranch(path: string): Promise<string> {
		return git('git branch --show-current', path)
	}

	gitLog(path: string): Promise<string> {
		return git('git log --pretty=format:"%h|%s|%ad" --date=short --no-merges -n 5', path)
	}

	async gitCheckpoint(path: string, message: string): Promise<string> {
		const safeMessage = message.replace(/"/g, '').slice(0, 200)
		await gitAllowStderr('git add -A', path)
		try {
			return await gitAllowStderr(`git commit -m "${safeMessage}"`, path)
		} catch (err) {
			return gitAllowStderr(`git stash push -u -m "${safeMessage}"`, path)
		}
	}

	async gitListCheckpoints(path: string): Promise<VoidGitCheckpoint[]> {
		const checkpoints: VoidGitCheckpoint[] = []
		try {
			const log = await gitAllowStderr('git log --pretty=format:"%h|%s" -n 20 --grep="^checkpoint "', path)
			for (const line of log.split(/\r?\n/)) {
				const [ref, ...rest] = line.split('|')
				if (!ref || !rest.length) continue
				checkpoints.push({ kind: 'commit', ref: ref.trim(), subject: rest.join('|').trim() })
			}
		} catch {
			// no commits yet
		}
		try {
			const stash = await gitAllowStderr('git stash list --pretty=format:"%gd|%s" -n 10', path)
			for (const line of stash.split(/\r?\n/)) {
				const [ref, ...rest] = line.split('|')
				if (!ref || !rest.length) continue
				if (!rest.join('|').includes('checkpoint')) continue
				checkpoints.push({ kind: 'stash', ref: ref.trim(), subject: rest.join('|').trim() })
			}
		} catch {
			// no stashes
		}
		return checkpoints
	}

	async gitRestoreCheckpoint(path: string, checkpoint: VoidGitCheckpoint): Promise<string> {
		if (!isSafeGitRef(checkpoint.ref)) {
			throw new Error(`Unsafe git ref: ${checkpoint.ref}`)
		}
		if (checkpoint.kind === 'stash') {
			return gitAllowStderr(`git stash apply "${checkpoint.ref}"`, path)
		}
		return gitAllowStderr(`git reset --hard "${checkpoint.ref}"`, path)
	}
}
