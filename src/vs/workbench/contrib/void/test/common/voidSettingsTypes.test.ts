/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { defaultModelsOfProvider, defaultProviderSettings } from '../../common/modelCapabilities.js';
import { VoidSettingsState } from '../../common/voidSettingsService.js';
import { customSettingNamesOfProvider, defaultGlobalSettings, defaultOverridesOfModel, defaultSettingsOfProvider, displayInfoOfFeatureName, displayInfoOfProviderName, displayInfoOfSettingName, featureNames, globalSettingNames, isFeatureNameDisabled, isProviderNameDisabled, localProviderNames, ModelSelection, modelSelectionsEqual, nonlocalProviderNames, ProviderName, providerNames, refreshableProviderNames, subTextMdOfProviderName, VoidStatefulModelInfo } from '../../common/voidSettingsTypes.js';

const emptyModelSelectionOfFeature = () => {
	const modelSelectionOfFeature = {} as VoidSettingsState['modelSelectionOfFeature'];
	for (const featureName of featureNames) { modelSelectionOfFeature[featureName] = null; }
	return modelSelectionOfFeature;
};

const settingsState = (opts: {
	modelsOfProvider?: Partial<Record<ProviderName, VoidStatefulModelInfo[]>>,
	didFillInOfProvider?: Partial<Record<ProviderName, boolean>>,
	modelSelectionOfFeature?: Partial<VoidSettingsState['modelSelectionOfFeature']>,
}): VoidSettingsState => {
	const settingsOfProvider = structuredClone(defaultSettingsOfProvider);
	for (const providerName of providerNames) {
		settingsOfProvider[providerName].models = opts.modelsOfProvider?.[providerName] ?? [];
		settingsOfProvider[providerName]._didFillInProviderSettings = opts.didFillInOfProvider?.[providerName];
	}
	const optionsOfModelSelection = {} as VoidSettingsState['optionsOfModelSelection'];
	for (const featureName of featureNames) { optionsOfModelSelection[featureName] = {}; }

	return {
		settingsOfProvider,
		modelSelectionOfFeature: { ...emptyModelSelectionOfFeature(), ...opts.modelSelectionOfFeature },
		optionsOfModelSelection,
		overridesOfModel: defaultOverridesOfModel,
		globalSettings: defaultGlobalSettings,
		mcpUserStateOfName: {},
		_modelOptions: [],
	};
};

const model = (modelName: string, isHidden = false): VoidStatefulModelInfo => ({ modelName, type: 'default', isHidden });


suite('Void - provider names', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('local and nonlocal provider names partition all provider names', () => {
		assert.deepStrictEqual([...localProviderNames, ...nonlocalProviderNames].sort(), [...providerNames].sort());
		assert.strictEqual(localProviderNames.some(p => (nonlocalProviderNames as string[]).includes(p)), false);
	});

	test('refreshable providers are exactly the local providers', () => {
		assert.deepStrictEqual([...refreshableProviderNames], [...localProviderNames]);
	});

	test('customSettingNamesOfProvider returns the provider specific settings', () => {
		assert.deepStrictEqual(customSettingNamesOfProvider('anthropic'), Object.keys(defaultProviderSettings.anthropic));
		assert.deepStrictEqual(customSettingNamesOfProvider('ollama'), Object.keys(defaultProviderSettings.ollama));
	});

	test('every provider has a display title and sub text', () => {
		for (const providerName of providerNames) {
			assert.ok(displayInfoOfProviderName(providerName).title, `${providerName} has no title`);
			assert.ok(subTextMdOfProviderName(providerName), `${providerName} has no sub text`);
		}
	});

	test('every provider has default settings containing its custom settings', () => {
		for (const providerName of providerNames) {
			const settings = defaultSettingsOfProvider[providerName];
			assert.deepStrictEqual(settings.models.map(m => m.modelName), [...defaultModelsOfProvider[providerName]]);
			for (const settingName of customSettingNamesOfProvider(providerName)) {
				assert.strictEqual(settingName in settings, true, `${providerName} default settings are missing ${settingName}`);
			}
		}
	});

	test('every custom setting of every provider has display info', () => {
		for (const providerName of providerNames) {
			for (const settingName of customSettingNamesOfProvider(providerName)) {
				const { title, placeholder } = displayInfoOfSettingName(providerName, settingName);
				assert.ok(title, `${providerName}.${settingName} has no title`);
				assert.strictEqual(typeof placeholder, 'string', `${providerName}.${settingName} has no placeholder`);
			}
		}
	});

	test('api keys are marked as password fields', () => {
		assert.strictEqual(displayInfoOfSettingName('anthropic', 'apiKey').isPasswordField, true);
	});
});


suite('Void - feature names', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('every feature has a display name', () => {
		for (const featureName of featureNames) {
			assert.ok(displayInfoOfFeatureName(featureName), `${featureName} has no display name`);
		}
		assert.strictEqual(displayInfoOfFeatureName('Ctrl+K'), 'Quick Edit');
		assert.strictEqual(displayInfoOfFeatureName('SCM'), 'Commit Message Generator');
	});
});


suite('Void - modelSelectionsEqual', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	const selection: ModelSelection = { providerName: 'anthropic', modelName: 'claude-3-7-sonnet-20250219' };

	test('is true for equal selections', () => {
		assert.strictEqual(modelSelectionsEqual(selection, { ...selection }), true);
	});

	test('is false when the model or provider differs', () => {
		assert.strictEqual(modelSelectionsEqual(selection, { ...selection, modelName: 'claude-3-5-haiku-20241022' }), false);
		assert.strictEqual(modelSelectionsEqual(selection, { ...selection, providerName: 'openRouter' }), false);
	});
});


suite('Void - isProviderNameDisabled', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('is false when the provider has models', () => {
		const state = settingsState({ modelsOfProvider: { anthropic: [model('claude-3-7-sonnet-20250219')] } });
		assert.strictEqual(isProviderNameDisabled('anthropic', state), false);
	});

	test('reports notFilledIn for an unfilled non-autodetected provider', () => {
		assert.strictEqual(isProviderNameDisabled('anthropic', settingsState({})), 'notFilledIn');
	});

	test('reports addModel for a filled in provider without models', () => {
		const state = settingsState({ didFillInOfProvider: { anthropic: true } });
		assert.strictEqual(isProviderNameDisabled('anthropic', state), 'addModel');
	});

	test('reports providerNotAutoDetected for autodetected providers without models', () => {
		for (const providerName of refreshableProviderNames) {
			assert.strictEqual(isProviderNameDisabled(providerName, settingsState({})), 'providerNotAutoDetected');
		}
	});
});


suite('Void - isFeatureNameDisabled', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('is false when the selected provider is enabled', () => {
		const state = settingsState({
			modelsOfProvider: { anthropic: [model('claude-3-7-sonnet-20250219')] },
			modelSelectionOfFeature: { Chat: { providerName: 'anthropic', modelName: 'claude-3-7-sonnet-20250219' } },
		});
		assert.strictEqual(isFeatureNameDisabled('Chat', state), false);
	});

	test('defers to the selected provider when it is disabled', () => {
		const state = settingsState({
			modelSelectionOfFeature: { Chat: { providerName: 'anthropic', modelName: 'claude-3-7-sonnet-20250219' } },
		});
		assert.strictEqual(isFeatureNameDisabled('Chat', state), 'notFilledIn');
	});

	test('reports needToEnableModel when a hidden model exists', () => {
		const state = settingsState({ modelsOfProvider: { anthropic: [model('claude-3-7-sonnet-20250219', true)] } });
		assert.strictEqual(isFeatureNameDisabled('Chat', state), 'needToEnableModel');
	});

	test('reports addModel when a provider is filled in but has no models', () => {
		const state = settingsState({ didFillInOfProvider: { anthropic: true } });
		assert.strictEqual(isFeatureNameDisabled('Chat', state), 'addModel');
	});

	test('reports addProvider when nothing is set up', () => {
		assert.strictEqual(isFeatureNameDisabled('Chat', settingsState({})), 'addProvider');
	});
});


suite('Void - global settings', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('globalSettingNames matches the default global settings', () => {
		assert.deepStrictEqual([...globalSettingNames].sort(), Object.keys(defaultGlobalSettings).sort());
	});
});
