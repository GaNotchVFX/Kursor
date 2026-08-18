/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { URI } from '../../../../../base/common/uri.js';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { ILanguageService } from '../../../../../editor/common/languages/language.js';
import { ModesRegistry } from '../../../../../editor/common/languages/modesRegistry.js';
import { LanguageService } from '../../../../../editor/common/services/languageService.js';
import { convertToVscodeLang, detectLanguage } from '../../common/helpers/languageHelpers.js';
import { separateOutFirstLine } from '../../common/helpers/util.js';

suite('Void - separateOutFirstLine', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('splits on \\n', () => {
		assert.deepStrictEqual(separateOutFirstLine('first\nsecond\nthird'), ['first', 'second\nthird']);
	});

	test('splits on \\r\\n', () => {
		assert.deepStrictEqual(separateOutFirstLine('first\r\nsecond'), ['first', 'second']);
	});

	test('prefers \\r\\n when both appear, even if \\n comes first', () => {
		assert.deepStrictEqual(separateOutFirstLine('a\nb\r\nc'), ['a\nb', 'c']);
	});

	test('returns undefined for the rest when there is a single line', () => {
		assert.deepStrictEqual(separateOutFirstLine('only line'), ['only line', undefined]);
	});

	test('handles a leading newline', () => {
		assert.deepStrictEqual(separateOutFirstLine('\nsecond'), ['', 'second']);
	});

	test('handles an empty string', () => {
		assert.deepStrictEqual(separateOutFirstLine(''), ['', undefined]);
	});
});


suite('Void - language helpers', () => {
	const store = ensureNoDisposablesAreLeakedInTestSuite();

	let languageService: ILanguageService;

	setup(() => {
		// the language service resets the platform language associations, so register after creating it
		languageService = store.add(new LanguageService());
		store.add(ModesRegistry.registerLanguage({ id: 'javascript', extensions: ['.js'] }));
		store.add(ModesRegistry.registerLanguage({ id: 'json', extensions: ['.json'] }));
		store.add(ModesRegistry.registerLanguage({ id: 'shellscript', extensions: ['.sh'], firstLine: '^#!.*\\bsh\\b' }));
	});

	test('detectLanguage uses the file extension', () => {
		assert.strictEqual(detectLanguage(languageService, { uri: URI.file('/a/b/c.js'), fileContents: undefined }), 'javascript');
		assert.strictEqual(detectLanguage(languageService, { uri: URI.file('/a/b/c.json'), fileContents: undefined }), 'json');
	});

	test('detectLanguage falls back to the first line of the contents', () => {
		const uri = URI.file('/a/b/script-without-an-extension');
		assert.strictEqual(detectLanguage(languageService, { uri, fileContents: undefined }), 'plaintext');
		assert.strictEqual(detectLanguage(languageService, { uri, fileContents: '#!/usr/bin/env sh\necho hi' }), 'shellscript');
	});

	test('detectLanguage returns plaintext when nothing is recognizable', () => {
		assert.strictEqual(detectLanguage(languageService, { uri: null, fileContents: undefined }), 'plaintext');
		assert.strictEqual(detectLanguage(languageService, { uri: URI.file('/a/b/c.unknownext'), fileContents: 'some text' }), 'plaintext');
	});

	test('convertToVscodeLang maps markdown languages to vscode languages', () => {
		assert.strictEqual(convertToVscodeLang(languageService, 'bash'), 'shellscript');
		assert.strictEqual(convertToVscodeLang(languageService, 'js'), 'typescript');
		assert.strictEqual(convertToVscodeLang(languageService, 'tsx'), 'typescriptreact');
		assert.strictEqual(convertToVscodeLang(languageService, 'yml'), 'yaml');
		assert.strictEqual(convertToVscodeLang(languageService, 'c++'), 'cpp');
	});

	test('convertToVscodeLang passes through languages it knows about', () => {
		assert.strictEqual(convertToVscodeLang(languageService, 'python'), 'python');
	});

	test('convertToVscodeLang falls back to plaintext for unknown languages', () => {
		assert.strictEqual(convertToVscodeLang(languageService, 'not-a-language'), 'plaintext');
	});
});
