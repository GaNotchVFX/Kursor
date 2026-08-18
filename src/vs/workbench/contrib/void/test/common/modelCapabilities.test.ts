/*--------------------------------------------------------------------------------------
 *  Copyright 2025 Glass Devtools, Inc. All rights reserved.
 *  Licensed under the Apache License, Version 2.0. See LICENSE.txt for more information.
 *--------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../base/test/common/utils.js';
import { defaultModelsOfProvider, defaultProviderSettings, getIsReasoningEnabledState, getModelCapabilities, getProviderCapabilities, getReservedOutputTokenSpace, getSendableReasoningInfo, ModelOverrides, modelOverrideKeys } from '../../common/modelCapabilities.js';
import { OverridesOfModel, ProviderName, providerNames } from '../../common/voidSettingsTypes.js';

const overridesOf = (providerName: ProviderName, modelName: string, overrides: Partial<ModelOverrides>): OverridesOfModel => {
	const overridesOfModel = {} as OverridesOfModel;
	for (const p of providerNames) { overridesOfModel[p] = {}; }
	overridesOfModel[providerName][modelName] = overrides;
	return overridesOfModel;
};

suite('Void - getModelCapabilities', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('recognizes an exactly matching model name', () => {
		const caps = getModelCapabilities('anthropic', 'claude-3-7-sonnet-20250219', undefined);
		assert.strictEqual(caps.isUnrecognizedModel, false);
		assert.strictEqual(caps.recognizedModelName, 'claude-3-7-sonnet-20250219');
		assert.strictEqual(caps.modelName, 'claude-3-7-sonnet-20250219');
		assert.strictEqual(caps.contextWindow, 200_000);
		assert.strictEqual(caps.supportsSystemMessage, 'separated');
	});

	test('falls back to a known model for a provider specific alias', () => {
		const caps = getModelCapabilities('anthropic', 'claude-3-7-sonnet-latest', undefined);
		assert.strictEqual(caps.isUnrecognizedModel, false);
		assert.strictEqual(caps.recognizedModelName, 'claude-3-7-sonnet-20250219');
		assert.strictEqual(caps.contextWindow, 200_000);
	});

	test('falls back by name for open source models on openAICompatible providers', () => {
		const caps = getModelCapabilities('openAICompatible', 'my-org/deepseek-r1-distill', undefined);
		assert.strictEqual(caps.isUnrecognizedModel, false);
		assert.strictEqual(caps.recognizedModelName, 'deepseekR1');
		assert.notStrictEqual(caps.reasoningCapabilities, false);
		// the user's model name is kept even though the capabilities come from a fallback
		assert.strictEqual(caps.modelName, 'my-org/deepseek-r1-distill');
	});

	test('normalizes a separated system message to system-role when falling back', () => {
		const caps = getModelCapabilities('openAICompatible', 'some-claude-model', undefined);
		assert.strictEqual(caps.isUnrecognizedModel, false);
		assert.strictEqual(caps.supportsSystemMessage, 'system-role');
	});

	test('returns default options for a model it cannot recognize', () => {
		const caps = getModelCapabilities('openAI', 'totally-made-up-model', undefined);
		assert.strictEqual(caps.isUnrecognizedModel, true);
		assert.strictEqual(caps.modelName, 'totally-made-up-model');
		assert.strictEqual(caps.contextWindow, 4_096);
		assert.strictEqual(caps.reservedOutputTokenSpace, 4_096);
		assert.strictEqual(caps.supportsFIM, false);
		assert.strictEqual(caps.reasoningCapabilities, false);
	});

	test('applies user overrides on top of a recognized model', () => {
		const overridesOfModel = overridesOf('anthropic', 'claude-3-7-sonnet-20250219', {
			contextWindow: 123,
			reservedOutputTokenSpace: 45,
			supportsSystemMessage: 'system-role',
			supportsFIM: true,
			reasoningCapabilities: false,
		});
		const caps = getModelCapabilities('anthropic', 'claude-3-7-sonnet-20250219', overridesOfModel);
		assert.strictEqual(caps.contextWindow, 123);
		assert.strictEqual(caps.reservedOutputTokenSpace, 45);
		assert.strictEqual(caps.supportsSystemMessage, 'system-role');
		assert.strictEqual(caps.supportsFIM, true);
		assert.strictEqual(caps.reasoningCapabilities, false);
	});

	test('overrides only apply to the overridden provider and model', () => {
		const overridesOfModel = overridesOf('anthropic', 'claude-3-7-sonnet-20250219', { contextWindow: 123 });
		assert.strictEqual(getModelCapabilities('anthropic', 'claude-3-5-haiku-20241022', overridesOfModel).contextWindow, 200_000);
		assert.strictEqual(getModelCapabilities('openAI', 'o3', overridesOfModel).contextWindow, 1_047_576);
	});

	test('every default model of every provider is recognized', () => {
		for (const providerName of providerNames) {
			for (const modelName of defaultModelsOfProvider[providerName]) {
				const caps = getModelCapabilities(providerName, modelName, undefined);
				assert.strictEqual(caps.isUnrecognizedModel, false, `${providerName}/${modelName} was not recognized`);
			}
		}
	});

	test('every override key can be overridden', () => {
		const overrides: Partial<ModelOverrides> = {
			contextWindow: 1,
			reservedOutputTokenSpace: 2,
			supportsSystemMessage: false,
			supportsFIM: true,
			reasoningCapabilities: false,
			additionalOpenAIPayload: { foo: 'bar' },
			specialToolFormat: 'openai-style',
		};
		assert.deepStrictEqual(Object.keys(overrides).sort(), [...modelOverrideKeys].sort());

		const caps = getModelCapabilities('anthropic', 'claude-3-7-sonnet-20250219', overridesOf('anthropic', 'claude-3-7-sonnet-20250219', overrides));
		for (const key of modelOverrideKeys) {
			assert.deepStrictEqual(caps[key], overrides[key], `${key} was not overridden`);
		}
	});
});


suite('Void - getProviderCapabilities', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('returns reasoning io settings for providers that have them', () => {
		const { providerReasoningIOSettings } = getProviderCapabilities('anthropic');
		assert.ok(providerReasoningIOSettings?.input?.includeInPayload);
		assert.deepStrictEqual(
			providerReasoningIOSettings.input.includeInPayload({ type: 'budget_slider_value', isReasoningEnabled: true, reasoningBudget: 2048 }),
			{ thinking: { type: 'enabled', budget_tokens: 2048 } }
		);
		assert.strictEqual(providerReasoningIOSettings.input.includeInPayload(null), null);
	});

	test('is defined for every provider', () => {
		for (const providerName of providerNames) {
			assert.doesNotThrow(() => getProviderCapabilities(providerName), `${providerName} has no provider capabilities`);
		}
	});
});


suite('Void - reasoning state', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('is off for models that do not support reasoning', () => {
		assert.strictEqual(getIsReasoningEnabledState('Chat', 'anthropic', 'claude-3-5-haiku-20241022', undefined, undefined), false);
	});

	test('defaults to on for Chat when the model supports reasoning', () => {
		assert.strictEqual(getIsReasoningEnabledState('Chat', 'anthropic', 'claude-3-7-sonnet-20250219', undefined, undefined), true);
	});

	test('defaults to off for non-Chat features when reasoning can be turned off', () => {
		assert.strictEqual(getIsReasoningEnabledState('Apply', 'anthropic', 'claude-3-7-sonnet-20250219', undefined, undefined), false);
	});

	test('defaults to on when reasoning cannot be turned off', () => {
		assert.strictEqual(getIsReasoningEnabledState('Apply', 'openAI', 'o3', undefined, undefined), true);
	});

	test('respects an explicit user choice', () => {
		assert.strictEqual(getIsReasoningEnabledState('Chat', 'anthropic', 'claude-3-7-sonnet-20250219', { reasoningEnabled: false }, undefined), false);
		assert.strictEqual(getIsReasoningEnabledState('Apply', 'anthropic', 'claude-3-7-sonnet-20250219', { reasoningEnabled: true }, undefined), true);
	});

	test('respects a user override that removes reasoning support', () => {
		const overridesOfModel = overridesOf('anthropic', 'claude-3-7-sonnet-20250219', { reasoningCapabilities: false });
		assert.strictEqual(getIsReasoningEnabledState('Chat', 'anthropic', 'claude-3-7-sonnet-20250219', undefined, overridesOfModel), false);
	});
});


suite('Void - getReservedOutputTokenSpace', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('uses the reasoning reserved space when reasoning is enabled', () => {
		assert.strictEqual(getReservedOutputTokenSpace('anthropic', 'claude-3-7-sonnet-20250219', { isReasoningEnabled: true, overridesOfModel: undefined }), 8192);
	});

	test('uses the normal reserved space when reasoning is disabled', () => {
		assert.strictEqual(getReservedOutputTokenSpace('anthropic', 'claude-3-7-sonnet-20250219', { isReasoningEnabled: false, overridesOfModel: undefined }), 8_192);
	});

	test('uses the normal reserved space for models without reasoning', () => {
		assert.strictEqual(getReservedOutputTokenSpace('anthropic', 'claude-3-5-haiku-20241022', { isReasoningEnabled: true, overridesOfModel: undefined }), 8_192);
	});
});


suite('Void - getSendableReasoningInfo', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('returns null when reasoning is not enabled', () => {
		assert.strictEqual(getSendableReasoningInfo('Apply', 'anthropic', 'claude-3-7-sonnet-20250219', { reasoningEnabled: false }, undefined), null);
	});

	test('returns null for models that do not support reasoning', () => {
		assert.strictEqual(getSendableReasoningInfo('Chat', 'anthropic', 'claude-3-5-haiku-20241022', undefined, undefined), null);
	});

	test('returns the budget slider default when nothing is selected', () => {
		assert.deepStrictEqual(
			getSendableReasoningInfo('Chat', 'anthropic', 'claude-3-7-sonnet-20250219', undefined, undefined),
			{ type: 'budget_slider_value', isReasoningEnabled: true, reasoningBudget: 1024 }
		);
	});

	test('returns the user selected reasoning budget', () => {
		assert.deepStrictEqual(
			getSendableReasoningInfo('Chat', 'anthropic', 'claude-3-7-sonnet-20250219', { reasoningEnabled: true, reasoningBudget: 4096 }, undefined),
			{ type: 'budget_slider_value', isReasoningEnabled: true, reasoningBudget: 4096 }
		);
	});

	test('returns the effort slider default when nothing is selected', () => {
		assert.deepStrictEqual(
			getSendableReasoningInfo('Chat', 'openAI', 'o3', undefined, undefined),
			{ type: 'effort_slider_value', isReasoningEnabled: true, reasoningEffort: 'low' }
		);
	});

	test('returns the user selected reasoning effort', () => {
		assert.deepStrictEqual(
			getSendableReasoningInfo('Chat', 'openAI', 'o3', { reasoningEnabled: true, reasoningEffort: 'high' }, undefined),
			{ type: 'effort_slider_value', isReasoningEnabled: true, reasoningEffort: 'high' }
		);
	});
});


suite('Void - default models of provider', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('has an entry for every provider', () => {
		assert.deepStrictEqual(Object.keys(defaultModelsOfProvider).sort(), Object.keys(defaultProviderSettings).sort());
	});

	test('has no duplicate model names within a provider', () => {
		for (const providerName of providerNames) {
			const models = defaultModelsOfProvider[providerName];
			assert.strictEqual(new Set(models).size, models.length, `${providerName} has duplicate default models`);
		}
	});
});
