/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import { VSBuffer } from '../../../../base/common/buffer.js';
import { Disposable } from '../../../../base/common/lifecycle.js';
import { env } from '../../../../base/common/process.js';
import { URI } from '../../../../base/common/uri.js';
import { IFileService } from '../../../../platform/files/common/files.js';
import { InstantiationType, registerSingleton } from '../../../../platform/instantiation/common/extensions.js';
import { createDecorator } from '../../../../platform/instantiation/common/instantiation.js';
import { TransferEditorType, TransferFilesInfo } from './extensionTransferTypes.js';


export interface IExtensionTransferService {
	readonly _serviceBrand: undefined; // services need this, just leave it undefined
	transferExtensions(os: 'mac' | 'windows' | 'linux' | null, fromEditor: TransferEditorType): Promise<string | undefined>
	deleteBlacklistExtensions(os: 'mac' | 'windows' | 'linux' | null): Promise<void>

}

export const IExtensionTransferService = createDecorator<IExtensionTransferService>('ExtensionTransferService');





// Define extensions to skip when transferring
const extensionBlacklist = [
	// ignore extensions
	'ms-vscode-remote.remote', // ms-vscode-remote.remote-ssh, ms-vscode-remote.remote-wsl
	'ms-vscode.remote', // ms-vscode.remote-explorer
	// ignore other AI copilots that could conflict with Void keybindings
	'sourcegraph.cody-ai',
	'continue.continue',
	'codeium.codeium',
	'saoudrizwan.claude-dev', // cline
	'rooveterinaryinc.roo-cline', // roo
	'supermaven.supermaven' // supermaven
	// 'github.copilot',
];


const isBlacklisted = (fsPath: string | undefined) => {
	return extensionBlacklist.find(bItem => fsPath?.includes(bItem))
}

// reads extensions.json at `from`, removes blacklisted entries, and writes the result to `to`
const writeFilteredExtensionsJson = async (fileService: IFileService, from: URI, to: URI) => {
	try {
		const contentsStr = await fileService.readFile(from)
		const json: any = JSON.parse(contentsStr.value.toString())
		const j2 = json.filter((entry: { identifier?: { id?: string } }) => !isBlacklisted(entry?.identifier?.id))
		const jsonStr = JSON.stringify(j2)
		await fileService.writeFile(to, VSBuffer.fromString(jsonStr))
	}
	catch {
		console.log('Error copying extensions.json, skipping')
	}
}

class ExtensionTransferService extends Disposable implements IExtensionTransferService {
	_serviceBrand: undefined;

	constructor(
		@IFileService private readonly _fileService: IFileService,
	) {
		super()
	}

	async transferExtensions(os: 'mac' | 'windows' | 'linux' | null, fromEditor: TransferEditorType) {
		const transferTheseFiles = transferTheseFilesOfOS(os, fromEditor)
		const fileService = this._fileService

		let errAcc = ''

		for (const { from, to, isExtensions } of transferTheseFiles) {
			// Check if the source file exists before attempting to copy
			try {
				if (!isExtensions) {
					console.log('transferring item', from, to)

					const exists = await fileService.exists(from)
					if (exists) {
						// Ensure the destination directory exists
						const toParent = URI.joinPath(to, '..')
						const toParentExists = await fileService.exists(toParent)
						if (!toParentExists) {
							await fileService.createFolder(toParent)
						}
						await fileService.copy(from, to, true)
					} else {
						console.log(`Skipping file that doesn't exist: ${from.toString()}`)
					}
				}
				// extensions folder
				else {
					console.log('transferring extensions...', from, to)
					const exists = await fileService.exists(from)
					if (exists) {
						const stat = await fileService.resolve(from)
						const toParent = URI.joinPath(to) // extensions/
						const toParentExists = await fileService.exists(toParent)
						if (!toParentExists) {
							await fileService.createFolder(toParent)
						}
						for (const extensionFolder of stat.children ?? []) {
							const from = extensionFolder.resource
							const to = URI.joinPath(toParent, extensionFolder.name)
							const toStat = await fileService.resolve(from)

							if (toStat.isDirectory) {
								if (!isBlacklisted(extensionFolder.resource.fsPath)) {
									await fileService.copy(from, to, true)
								}
							}
							else if (toStat.isFile) {
								if (extensionFolder.name === 'extensions.json') {
									await writeFilteredExtensionsJson(fileService, from, to)
								}
							}
						}

					} else {
						console.log(`Skipping file that doesn't exist: ${from.toString()}`)
					}
					console.log('done transferring extensions.')
				}
			}
			catch (e) {
				console.error('Error copying file:', e)
				errAcc += `Error copying ${from.toString()}: ${e}\n`
			}
		}

		if (errAcc) return errAcc
		return undefined
	}

	async deleteBlacklistExtensions(os: 'mac' | 'windows' | 'linux' | null) {
		const fileService = this._fileService
		const extensionsURI = getExtensionsFolder(os)
		if (!extensionsURI) return
		const eURI = await fileService.resolve(extensionsURI)
		for (const child of eURI.children ?? []) {


			try {
				if (child.isDirectory) {
					// if is blacklisted
					if (isBlacklisted(child.resource.fsPath)) {
						console.log('Deleting extension', child.resource.fsPath)
						await fileService.del(child.resource, { recursive: true, useTrash: true })
					}
				}
				else if (child.isFile) {
					// if is extensions.json

					if (child.name === 'extensions.json') {
						console.log('Updating extensions.json', child.resource.fsPath)
						await writeFilteredExtensionsJson(fileService, child.resource, child.resource)
					}
				}
			}
			catch (e) {
				console.error('Could not delete extension', child.resource.fsPath, e)
			}
		}
	}
}


registerSingleton(IExtensionTransferService, ExtensionTransferService, InstantiationType.Eager); // lazily loaded, even if Eager









const VOID_APP_NAME = 'Void'
const VOID_DOT_FOLDER = '.void-editor'

// app folder name (where settings.json lives) and dot folder name (where extensions live) of each editor
const foldersOfEditor: { [editor in TransferEditorType]: { appName: string, dotFolder: string } } = {
	'VS Code': { appName: 'Code', dotFolder: '.vscode' },
	'Cursor': { appName: 'Cursor', dotFolder: '.cursor' },
	'Windsurf': { appName: 'Windsurf', dotFolder: '.windsurf' },
}

const fileURI = (...pathSegments: string[]) => URI.joinPath(URI.from({ scheme: 'file' }), ...pathSegments)

const requireEnvVar = (varName: string, displayName: string) => {
	const value = env[varName]
	if (!value) throw new Error(`variable for ${displayName} location not found`)
	return value
}

// where an editor's User/ folder and dot folder live, given the OS
const folderLocationsOfOS = (os: 'mac' | 'windows' | 'linux'): { userDirOf: (appName: string) => URI, dotFolderDirOf: (dotFolder: string) => URI } => {
	if (os === 'mac') {
		const homeDir = env['HOME']
		if (!homeDir) throw new Error(`$HOME not found`)
		return {
			userDirOf: appName => fileURI(homeDir, 'Library', 'Application Support', appName, 'User'),
			dotFolderDirOf: dotFolder => fileURI(homeDir, dotFolder),
		}
	}
	if (os === 'linux') {
		const homeDir = requireEnvVar('HOME', '$HOME')
		return {
			userDirOf: appName => fileURI(homeDir, '.config', appName, 'User'),
			dotFolderDirOf: dotFolder => fileURI(homeDir, dotFolder),
		}
	}
	const appdata = requireEnvVar('APPDATA', '%APPDATA%')
	const userprofile = requireEnvVar('USERPROFILE', '%USERPROFILE%')
	return {
		userDirOf: appName => fileURI(appdata, appName, 'User'),
		dotFolderDirOf: dotFolder => fileURI(userprofile, dotFolder),
	}
}

const transferTheseFilesOfOS = (os: 'mac' | 'windows' | 'linux' | null, fromEditor: TransferEditorType = 'VS Code'): TransferFilesInfo => {
	if (os === null)
		throw new Error(`One-click switch is not possible in this environment.`)

	const editorFolders = foldersOfEditor[fromEditor]
	if (!editorFolders)
		throw new Error(`os '${os}' not recognized or editor type '${fromEditor}' not supported for this OS`)

	const { userDirOf, dotFolderDirOf } = folderLocationsOfOS(os)
	const fromUserDir = userDirOf(editorFolders.appName)
	const toUserDir = userDirOf(VOID_APP_NAME)

	return [{
		from: URI.joinPath(fromUserDir, 'settings.json'),
		to: URI.joinPath(toUserDir, 'settings.json'),
	}, {
		from: URI.joinPath(fromUserDir, 'keybindings.json'),
		to: URI.joinPath(toUserDir, 'keybindings.json'),
	}, {
		from: URI.joinPath(dotFolderDirOf(editorFolders.dotFolder), 'extensions'),
		to: URI.joinPath(dotFolderDirOf(VOID_DOT_FOLDER), 'extensions'),
		isExtensions: true,
	}]
}


const getExtensionsFolder = (os: 'mac' | 'windows' | 'linux' | null) => {
	const t = transferTheseFilesOfOS(os, 'VS Code') // from editor doesnt matter
	return t.find(f => f.isExtensions)?.to
}
