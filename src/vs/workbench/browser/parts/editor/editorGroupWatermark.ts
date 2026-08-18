/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { localize } from '../../../../nls.js';
import { Disposable, DisposableStore, IDisposable, toDisposable } from '../../../../base/common/lifecycle.js';
import { isMacintosh, isNative, OS } from '../../../../base/common/platform.js';
import { IKeybindingService } from '../../../../platform/keybinding/common/keybinding.js';
import { IWorkspaceContextService, WorkbenchState } from '../../../../platform/workspace/common/workspace.js';
import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
import { append, clearNode, $, h, addDisposableListener } from '../../../../base/browser/dom.js';
import { KeybindingLabel } from '../../../../base/browser/ui/keybindingLabel/keybindingLabel.js';
import { ICommandService } from '../../../../platform/commands/common/commands.js';
import { defaultKeybindingLabelStyles } from '../../../../platform/theme/browser/defaultStyles.js';
import { editorForeground, registerColor, transparent } from '../../../../platform/theme/common/colorRegistry.js';
import { IThemeService } from '../../../../platform/theme/common/themeService.js';
import { isRecentFolder, IWorkspacesService } from '../../../../platform/workspaces/common/workspaces.js';
import { IHostService } from '../../../services/host/browser/host.js';
import { ILabelService, Verbosity } from '../../../../platform/label/common/label.js';
import { ColorScheme } from '../../web.api.js';
import { OpenFileFolderAction, OpenFolderAction } from '../../actions/workspaceActions.js';
import { IWindowOpenable } from '../../../../platform/window/common/window.js';
import { splitRecentLabel } from '../../../../base/common/labels.js';
import { IViewsService } from '../../../services/views/common/viewsService.js';
import { INotificationService, Severity } from '../../../../platform/notification/common/notification.js';

/* eslint-disable */ // Void
import { VOID_CTRL_K_ACTION_ID, VOID_CTRL_L_ACTION_ID } from '../../../contrib/void/browser/actionIDs.js';
import { VIEWLET_ID as REMOTE_EXPLORER_VIEWLET_ID } from '../../../contrib/remote/browser/remoteExplorer.js';
import { ILLMMessageService } from '../../../contrib/void/common/sendLLMMessageService.js';
import { IVoidSettingsService } from '../../../contrib/void/common/voidSettingsService.js';
import { FeatureName } from '../../../contrib/void/common/voidSettingsTypes.js';
import { IVoidSCMService, VoidGitCheckpoint } from '../../../contrib/void/common/voidSCMTypes.js';
import { FileAccess } from '../../../../base/common/network.js';
import { mountAgentSprite, makeSpeechBubble } from '../../../contrib/void/browser/helperAgents.js';
/* eslint-enable */

const VOID_OPEN_SIDEBAR_ACTION_ID = 'void.sidebar.open';
const BOOST_MODEL = 'qwen-coder-32k';
const ECO_MODEL = 'qwen2.5-coder:14b-instruct-q4_K_M';
const CHAT_FEATURES: FeatureName[] = ['Chat', 'Ctrl+K', 'Apply', 'SCM'];

// interface WatermarkEntry {
// 	readonly id: string;
// 	readonly text: string;
// 	readonly when?: {
// 		native?: ContextKeyExpression;
// 		web?: ContextKeyExpression;
// 	};
// }

// const showCommands: WatermarkEntry = { text: localize('watermark.showCommands', "Show All Commands"), id: 'workbench.action.showCommands' };
// const gotoFile: WatermarkEntry = { text: localize('watermark.quickAccess', "Go to File"), id: 'workbench.action.quickOpen' };
// const openFile: WatermarkEntry = { text: localize('watermark.openFile', "Open File"), id: 'workbench.action.files.openFile' };
// const openFolder: WatermarkEntry = { text: localize('watermark.openFolder', "Open Folder"), id: 'workbench.action.files.openFolder' };
// const openFileOrFolder: WatermarkEntry = { text: localize('watermark.openFileFolder', "Open File or Folder"), id: 'workbench.action.files.openFileFolder' };
// const openRecent: WatermarkEntry = { text: localize('watermark.openRecent', "Open Recent"), id: 'workbench.action.openRecent' };
// const newUntitledFile: WatermarkEntry = { text: localize('watermark.newUntitledFile', "New Untitled Text File"), id: 'workbench.action.files.newUntitledFile' };
// const findInFiles: WatermarkEntry = { text: localize('watermark.findInFiles', "Find in Files"), id: 'workbench.action.findInFiles' };
// const toggleTerminal: WatermarkEntry = { text: localize({ key: 'watermark.toggleTerminal', comment: ['toggle is a verb here'] }, "Toggle Terminal"), id: 'workbench.action.terminal.toggleTerminal', when: { web: ContextKeyExpr.equals('terminalProcessSupported', true) } };
// const startDebugging: WatermarkEntry = { text: localize('watermark.startDebugging', "Start Debugging"), id: 'workbench.action.debug.start', when: { web: ContextKeyExpr.equals('terminalProcessSupported', true) } };
// const openSettings: WatermarkEntry = { text: localize('watermark.openSettings', "Open Settings"), id: 'workbench.action.openSettings' };

// const showCopilot = ContextKeyExpr.or(ContextKeyExpr.equals('chatSetupHidden', false), ContextKeyExpr.equals('chatSetupInstalled', true));
// const openChat: WatermarkEntry = { text: localize('watermark.openChat', "Open Chat"), id: 'workbench.action.chat.open', when: { native: showCopilot, web: showCopilot } };
// const openCopilotEdits: WatermarkEntry = { text: localize('watermark.openCopilotEdits', "Open Copilot Edits"), id: 'workbench.action.chat.openEditSession', when: { native: showCopilot, web: showCopilot } };

// const emptyWindowEntries: WatermarkEntry[] = coalesce([
// 	showCommands,
// 	...(isMacintosh && !isWeb ? [openFileOrFolder] : [openFile, openFolder]),
// 	openRecent,
// 	isMacintosh && !isWeb ? newUntitledFile : undefined, // fill in one more on macOS to get to 5 entries
// 	openChat
// ]);

// const randomEmptyWindowEntries: WatermarkEntry[] = [
// 	/* Nothing yet */
// ];

// const workspaceEntries: WatermarkEntry[] = [
// 	showCommands,
// 	gotoFile,
// 	openChat
// ];

// const randomWorkspaceEntries: WatermarkEntry[] = [
// 	findInFiles,
// 	startDebugging,
// 	toggleTerminal,
// 	openSettings,
// 	openCopilotEdits
// ];


export class EditorGroupWatermark extends Disposable {
	private readonly shortcuts: HTMLElement;
	private readonly transientDisposables = this._register(new DisposableStore());
	// private enabled: boolean = false;
	private workbenchState: WorkbenchState;
	private currentDisposables = new Set<IDisposable>();

	constructor(
		container: HTMLElement,
		@IKeybindingService private readonly keybindingService: IKeybindingService,
		@IWorkspaceContextService private readonly contextService: IWorkspaceContextService,
		// @IContextKeyService private readonly contextKeyService: IContextKeyService,
		@IConfigurationService private readonly configurationService: IConfigurationService,
		@IThemeService private readonly themeService: IThemeService,
		@IWorkspacesService private readonly workspacesService: IWorkspacesService,
		@ICommandService private readonly commandService: ICommandService,
		@IHostService private readonly hostService: IHostService,
		@ILabelService private readonly labelService: ILabelService,
		@IViewsService private readonly viewsService: IViewsService,
		@ILLMMessageService private readonly llmMessageService: ILLMMessageService,
		@IVoidSettingsService private readonly voidSettingsService: IVoidSettingsService,
		@IVoidSCMService private readonly voidSCMService: IVoidSCMService,
		@INotificationService private readonly notificationService: INotificationService,
	) {
		super();

		const elements = h('.editor-group-watermark', [
			h('.letterpress@icon'),
			h('.shortcuts@shortcuts'),
		]);

		append(container, elements.root);
		this.shortcuts = elements.shortcuts; // shortcuts div is modified on render()

		// void icon style
		const updateTheme = () => {
			const theme = this.themeService.getColorTheme().type
			const isDark = theme === ColorScheme.DARK || theme === ColorScheme.HIGH_CONTRAST_DARK
			elements.icon.style.maxWidth = '220px'
			elements.icon.style.opacity = '50%'
			elements.icon.style.filter = isDark ? '' : 'invert(1)' //brightness(.5)
		}
		updateTheme()
		this._register(
			this.themeService.onDidColorThemeChange(updateTheme)
		)

		this.registerListeners();

		this.workbenchState = contextService.getWorkbenchState();
		this.render();
	}

	private registerListeners(): void {
		this._register(this.configurationService.onDidChangeConfiguration(e => {
			if (e.affectsConfiguration('workbench.tips.enabled')) {
				this.render();
			}
		}));

		this._register(this.contextService.onDidChangeWorkbenchState(workbenchState => {
			if (this.workbenchState === workbenchState) {
				return;
			}

			this.workbenchState = workbenchState;
			this.render();
		}));

		// const allEntriesWhenClauses = [...noFolderEntries, ...folderEntries].filter(entry => entry.when !== undefined).map(entry => entry.when!);
		// const allKeys = new Set<string>();
		// allEntriesWhenClauses.forEach(when => when.keys().forEach(key => allKeys.add(key)));
		// this._register(this.contextKeyService.onDidChangeContext(e => {
		// 	if (e.affectsSome(allKeys)) {
		// 		this.render();
		// 	}
		// }));
	}

	private workspacePath(): string | undefined {
		return this.contextService.getWorkspace().folders[0]?.uri.fsPath;
	}

	private pointChatAt(modelName: string): void {
		this.voidSettingsService.addModel('ollama', modelName);
		for (const featureName of CHAT_FEATURES) {
			this.voidSettingsService.setModelSelectionOfFeature(featureName, { providerName: 'ollama', modelName });
		}
	}

	private pointTabAt(modelName: string): void {
		this.voidSettingsService.addModel('ollama', modelName);
		this.voidSettingsService.setModelSelectionOfFeature('Autocomplete', { providerName: 'ollama', modelName });
	}

	private probeOllama(): Promise<boolean> {
		return new Promise(resolve => {
			let settled = false;
			let timeoutId: ReturnType<typeof setTimeout> | undefined;
			const finish = (ok: boolean) => {
				if (settled) {
					return;
				}
				settled = true;
				if (timeoutId !== undefined) {
					clearTimeout(timeoutId);
				}
				resolve(ok);
			};
			timeoutId = setTimeout(() => finish(false), 5000);
			const timeoutDisposable = toDisposable(() => {
				clearTimeout(timeoutId);
				finish(false);
			});
			this.transientDisposables.add(timeoutDisposable);
			this.currentDisposables.add(timeoutDisposable);
			this.llmMessageService.ollamaList({
				providerName: 'ollama',
				onSuccess: () => finish(true),
				onError: () => finish(false),
			});
		});
	}

	private createKursorButton(label: string, primary: boolean, extraWidth?: string): HTMLButtonElement {
		const button = h('button');
		button.root.classList.add(primary ? 'void-openfolder-button' : 'void-openssh-button', 'monaco-button');
		button.root.style.display = 'block';
		if (extraWidth) {
			button.root.style.width = extraWidth;
		}
		button.root.textContent = label;
		return button.root as HTMLButtonElement;
	}

	private mountClippy(parent: HTMLElement): void {
		const KEY = 'kursorClippyDismissed';
		let dismissed = false;
		try {
			const gs = (this.voidSettingsService.state as any)?.globalSettings;
			dismissed = !!(gs && gs[KEY] === true);
		} catch {
			dismissed = false;
		}
		if (dismissed) {
			return;
		}
		const tips: Array<[string, string]> = [
			['ASK', 'the whole point — opens chat, your local model writes code. No cloud, no bill.'],
			['BOOST', 'loads the heavy 32k model for 30 min. Great for big refactors.'],
			['ECO', 'the fast 14b model; frees your GPU the moment you stop.'],
			['SHOW', 'unloads every model — hit this on VJ nights so the GPU is free.'],
			['CHECKPOINT', 'a one-click timestamped save of your work (open a folder first).'],
			['RESTORE', 'roll back to any checkpoint, with a confirm prompt first.'],
		];
		let i = 0;

		const bubble = $('div');
		bubble.style.display = 'flex';
		bubble.style.alignItems = 'flex-start';
		bubble.style.gap = '6px';
		bubble.style.maxWidth = '400px';
		bubble.style.margin = '0 0 14px 0';
		bubble.style.textAlign = 'left';

		const clip = $('div');
		clip.style.flexShrink = '0';
		const mediaRoot = FileAccess.asBrowserUri('vs/workbench/contrib/void/browser/media/HelperSpriteSheets/').toString(true);
		const disposeSprite = mountAgentSprite(clip, 'greeter', mediaRoot, { size: 72, playGreetThenIdle: true });
		this.transientDisposables.add(toDisposable(disposeSprite));

		const balloon = makeSpeechBubble();
		const body = balloon.el;
		const text = { set textContent(s: string | null) { balloon.setText(s ?? ''); } } as { textContent: string | null };
		const controls = $('div');
		controls.style.marginTop = '8px';
		controls.style.display = 'flex';
		controls.style.gap = '8px';

		const nextBtn = this.createKursorButton('Next tip', false);
		nextBtn.style.width = 'auto';
		nextBtn.style.padding = '2px 10px';
		nextBtn.style.fontSize = '12px';
		const gotItBtn = this.createKursorButton('Got it', false);
		gotItBtn.style.width = 'auto';
		gotItBtn.style.padding = '2px 10px';
		gotItBtn.style.fontSize = '12px';

		const renderTip = () => {
			const [name, desc] = tips[i];
			text.textContent = `It looks like you're building a code editor! ${name} is ${desc}`;
			clip.animate([{ transform: 'rotate(-10deg)' }, { transform: 'rotate(0deg)' }], { duration: 200 });
		};
		renderTip();

		const nextListener = addDisposableListener(nextBtn, 'click', () => {
			i = (i + 1) % tips.length;
			renderTip();
		});
		const dismiss = () => {
			this.voidSettingsService.setGlobalSetting(KEY as any, true as any);
			bubble.remove();
		};
		const gotItListener = addDisposableListener(gotItBtn, 'click', dismiss);
		this.transientDisposables.add(nextListener);
		this.transientDisposables.add(gotItListener);
		this.currentDisposables.add(nextListener);
		this.currentDisposables.add(gotItListener);

		controls.appendChild(nextBtn);
		controls.appendChild(gotItBtn);
		body.appendChild(controls);
		bubble.appendChild(clip);
		bubble.appendChild(body);
		parent.appendChild(bubble);
	}

	private mountKursorRow(parent: HTMLElement): void {
		const checking = $('span');
		checking.textContent = 'Checking local AI…';
		checking.style.opacity = '0.8';
		parent.appendChild(checking);

		const buttons: HTMLButtonElement[] = [];
		let busy = false;
		const setBusy = (on: boolean) => {
			busy = on;
			for (const button of buttons) {
				button.disabled = on;
				button.style.opacity = on ? '0.4' : '1';
				button.style.cursor = on ? 'default' : 'pointer';
			}
		};

		const bindClick = (button: HTMLButtonElement, onClick: () => void) => {
			const listener = addDisposableListener(button, 'click', () => {
				if (busy || button.disabled) {
					return;
				}
				onClick();
			});
			this.transientDisposables.add(listener);
			this.currentDisposables.add(listener);
		};

		const onAsk = () => {
			this.voidSettingsService.setGlobalSetting('isOnboardingComplete', true);
			void this.commandService.executeCommand(VOID_OPEN_SIDEBAR_ACTION_ID);
		};

		const onShow = async () => {
			setBusy(true);
			try {
				const result = await this.llmMessageService.ollamaUnloadAll();
				const vram = result.vramBeforeMiB !== null && result.vramAfterMiB !== null
					? ` VRAM ${result.vramBeforeMiB}→${result.vramAfterMiB} MiB`
					: '';
				const leftover = result.remaining.length ? ` still loaded: ${result.remaining.join(', ')}` : ' VRAM released';
				this.notificationService.info(`SHOW: unloaded ${result.unloaded.length || 'none'}.${leftover}${vram}`);
			} catch (err) {
				this.notificationService.info(`SHOW failed: ${err}`);
			} finally {
				setBusy(false);
			}
		};

		const onBoost = async () => {
			setBusy(true);
			try {
				this.pointChatAt(BOOST_MODEL);
				this.pointTabAt(ECO_MODEL);
				await this.llmMessageService.ollamaKeepAlive(BOOST_MODEL, '30m');
				this.notificationService.info('BOOST');
			} catch (err) {
				this.notificationService.info(`BOOST failed: ${err}`);
			} finally {
				setBusy(false);
			}
		};

		const onEco = async () => {
			setBusy(true);
			try {
				this.pointChatAt(ECO_MODEL);
				this.pointTabAt(ECO_MODEL);
				await this.llmMessageService.ollamaKeepAlive(ECO_MODEL, 0);
				this.notificationService.info('ECO');
			} catch (err) {
				this.notificationService.info(`ECO failed: ${err}`);
			} finally {
				setBusy(false);
			}
		};

		const onCheckpoint = async () => {
			const path = this.workspacePath();
			if (!path) {
				this.notificationService.info('CHECKPOINT: open a folder first.');
				return;
			}
			setBusy(true);
			const message = `checkpoint ${new Date().toISOString()}`;
			try {
				const result = await this.voidSCMService.gitCheckpoint(path, message);
				this.notificationService.info(result ? `CHECKPOINT: ${result.split('\n')[0]}` : `Checkpoint saved: ${message}`);
			} catch (err) {
				this.notificationService.info(`CHECKPOINT failed: ${err}`);
			} finally {
				setBusy(false);
			}
		};

		const restorePick = async (checkpoint: VoidGitCheckpoint) => {
			const path = this.workspacePath();
			if (!path) {
				return;
			}
			this.notificationService.prompt(
				Severity.Warning,
				`Restore ${checkpoint.subject}? This can overwrite local files.`,
				[
					{
						label: 'Restore',
						run: () => {
							void (async () => {
								setBusy(true);
								try {
									const result = await this.voidSCMService.gitRestoreCheckpoint(path, checkpoint);
									this.notificationService.info(result ? `RESTORE: ${result.split('\n')[0]}` : `Restored ${checkpoint.subject}`);
								} catch (err) {
									this.notificationService.info(`RESTORE failed: ${err}`);
								} finally {
									setBusy(false);
								}
							})();
						}
					},
					{ label: 'Cancel', run: () => undefined, isSecondary: true }
				]
			);
		};

		const onRestore = async () => {
			const path = this.workspacePath();
			if (!path) {
				this.notificationService.info('RESTORE: open a folder first.');
				return;
			}
			setBusy(true);
			try {
				const list = await this.voidSCMService.gitListCheckpoints(path);
				clearNode(checkpointBox);
				if (!list.length) {
					this.notificationService.info('RESTORE: no checkpoints yet');
					return;
				}
				for (const checkpoint of list) {
					const pick = this.createKursorButton(`${checkpoint.kind} ${checkpoint.subject}`, false);
					pick.style.width = 'auto';
					pick.style.maxWidth = '360px';
					checkpointBox.appendChild(pick);
					buttons.push(pick);
					bindClick(pick, () => { void restorePick(checkpoint); });
				}
			} catch (err) {
				this.notificationService.info(`RESTORE failed: ${err}`);
			} finally {
				setBusy(false);
			}
		};

		const onSetupLocalAI = () => {
			this.voidSettingsService.setGlobalSetting('isOnboardingComplete', false);
		};

		const checkpointBox = $('div');
		checkpointBox.style.display = 'flex';
		checkpointBox.style.flexDirection = 'column';
		checkpointBox.style.alignItems = 'center';
		checkpointBox.style.gap = '4px';

		void this.probeOllama().then(reachable => {
			if (!parent.isConnected) {
				return;
			}
			clearNode(parent);
			if (!reachable) {
				const setup = this.createKursorButton('Set up local AI', true);
				parent.appendChild(setup);
				buttons.push(setup);
				bindClick(setup, onSetupLocalAI);
				return;
			}

			this.mountClippy(parent);

			const ask = this.createKursorButton('ASK', true, '160px');
			parent.appendChild(ask);
			buttons.push(ask);
			bindClick(ask, onAsk);

			const row = $('div');
			row.style.display = 'flex';
			row.style.flexWrap = 'wrap';
			row.style.justifyContent = 'center';
			row.style.gap = '8px';
			parent.appendChild(row);

			const specs: Array<{ label: string; onClick: () => void }> = [
				{ label: 'BOOST', onClick: () => { void onBoost(); } },
				{ label: 'ECO', onClick: () => { void onEco(); } },
				{ label: 'SHOW', onClick: () => { void onShow(); } },
				{ label: 'CHECKPOINT', onClick: () => { void onCheckpoint(); } },
				{ label: 'RESTORE', onClick: () => { void onRestore(); } },
			];
			for (const spec of specs) {
				const button = this.createKursorButton(spec.label, false);
				row.appendChild(button);
				buttons.push(button);
				bindClick(button, spec.onClick);
			}

			parent.appendChild(checkpointBox);
		});
	}

	private render(): void {

		this.clear();
		const voidIconBox = append(this.shortcuts, $('.watermark-box'));
		const recentsBox = append(this.shortcuts, $('div'));
		recentsBox.style.display = 'flex'
		recentsBox.style.flex = 'row'
		recentsBox.style.justifyContent = 'center'


		const update = async () => {

			// put async at top so don't need to wait (this prevents a jitter on load)
			const recentlyOpened = await this.workspacesService.getRecentlyOpened()
				.catch(() => ({ files: [], workspaces: [] })).then(w => w.workspaces);

			clearNode(voidIconBox);
			clearNode(recentsBox);

			this.currentDisposables.forEach(label => label.dispose());
			this.currentDisposables.clear();


			// Void - if the workbench is empty, show open
			if (this.contextService.getWorkbenchState() === WorkbenchState.EMPTY) {

				// Create a flex container for buttons with vertical direction
				const buttonContainer = $('div');
				buttonContainer.style.display = 'flex';
				buttonContainer.style.flexDirection = 'column'; // Change to column for vertical stacking
				buttonContainer.style.alignItems = 'center'; // Center the buttons horizontally
				buttonContainer.style.gap = '8px'; // Reduce gap between buttons from 16px to 8px
				buttonContainer.style.marginBottom = '16px';
				voidIconBox.appendChild(buttonContainer);

				// Open a folder
				const openFolderButton = h('button')
				openFolderButton.root.classList.add('void-openfolder-button')
				openFolderButton.root.style.display = 'block'
				openFolderButton.root.style.width = '124px' // Set width to 124px as requested
				openFolderButton.root.textContent = 'Open Folder'
				openFolderButton.root.onclick = () => {
					this.commandService.executeCommand(isMacintosh && isNative ? OpenFileFolderAction.ID : OpenFolderAction.ID)
					// if (this.contextKeyService.contextMatchesRules(ContextKeyExpr.and(WorkbenchStateContext.isEqualTo('workspace')))) {
					// 	this.commandService.executeCommand(OpenFolderViaWorkspaceAction.ID);
					// } else {
					// 	this.commandService.executeCommand(isMacintosh ? 'workbench.action.files.openFileFolder' : 'workbench.action.files.openFolder');
					// }
				}
				buttonContainer.appendChild(openFolderButton.root);

				// Open SSH button
				const openSSHButton = h('button')
				openSSHButton.root.classList.add('void-openssh-button')
				openSSHButton.root.style.display = 'block'
				openSSHButton.root.style.backgroundColor = '#5a5a5a' // Made darker than the default gray
				openSSHButton.root.style.width = '124px' // Set width to 124px as requested
				openSSHButton.root.textContent = 'Open SSH'
				openSSHButton.root.onclick = () => {
					this.viewsService.openViewContainer(REMOTE_EXPLORER_VIEWLET_ID);
				}
				buttonContainer.appendChild(openSSHButton.root);

				const kursorBox = $('div');
				kursorBox.style.display = 'flex';
				kursorBox.style.flexDirection = 'column';
				kursorBox.style.alignItems = 'center';
				kursorBox.style.gap = '8px';
				kursorBox.style.marginTop = '8px';
				buttonContainer.appendChild(kursorBox);
				this.mountKursorRow(kursorBox);

				// Recents
				if (recentlyOpened.length !== 0) {

					voidIconBox.append(
						...recentlyOpened.map((w, i) => {

							let fullPath: string;
							let windowOpenable: IWindowOpenable;
							if (isRecentFolder(w)) {
								windowOpenable = { folderUri: w.folderUri };
								fullPath = w.label || this.labelService.getWorkspaceLabel(w.folderUri, { verbose: Verbosity.LONG });
							}
							else {
								return null
								// fullPath = w.label || this.labelService.getWorkspaceLabel(w.workspace, { verbose: Verbosity.LONG });
								// windowOpenable = { workspaceUri: w.workspace.configPath };
							}


							const { name, parentPath } = splitRecentLabel(fullPath);

							const linkSpan = $('span');
							linkSpan.classList.add('void-link')
							linkSpan.style.display = 'flex'
							linkSpan.style.gap = '4px'
							linkSpan.style.padding = '8px'

							linkSpan.addEventListener('click', e => {
								this.hostService.openWindow([windowOpenable], {
									forceNewWindow: e.ctrlKey || e.metaKey,
									remoteAuthority: w.remoteAuthority || null // local window if remoteAuthority is not set or can not be deducted from the openable
								});
								e.preventDefault();
								e.stopPropagation();
							});

							const nameSpan = $('span');
							nameSpan.innerText = name;
							nameSpan.title = fullPath;
							linkSpan.appendChild(nameSpan);

							const dirSpan = $('span');
							dirSpan.style.paddingLeft = '4px';
							dirSpan.style.whiteSpace = 'nowrap';
							dirSpan.style.overflow = 'hidden';
							dirSpan.style.maxWidth = '300px';
							dirSpan.innerText = parentPath;
							dirSpan.title = fullPath;

							linkSpan.appendChild(dirSpan);

							return linkSpan
						})
							.filter(v => !!v)
							.slice(0, 5) // take 5 most recent
					)
				}

			}
			else {

				// show them Void keybindings
				const keys = this.keybindingService.lookupKeybinding(VOID_CTRL_L_ACTION_ID);
				const dl = append(voidIconBox, $('dl'));
				const dt = append(dl, $('dt'));
				dt.textContent = 'Chat'
				const dd = append(dl, $('dd'));
				const label = new KeybindingLabel(dd, OS, { renderUnboundKeybindings: true, ...defaultKeybindingLabelStyles });
				if (keys)
					label.set(keys);
				this.currentDisposables.add(label);


				const keys2 = this.keybindingService.lookupKeybinding(VOID_CTRL_K_ACTION_ID);
				const dl2 = append(voidIconBox, $('dl'));
				const dt2 = append(dl2, $('dt'));
				dt2.textContent = 'Quick Edit'
				const dd2 = append(dl2, $('dd'));
				const label2 = new KeybindingLabel(dd2, OS, { renderUnboundKeybindings: true, ...defaultKeybindingLabelStyles });
				if (keys2)
					label2.set(keys2);
				this.currentDisposables.add(label2);

				// const keys3 = this.keybindingService.lookupKeybinding('workbench.action.openGlobalKeybindings');
				// const button3 = append(recentsBox, $('button'));
				// button3.textContent = `Void Settings`
				// button3.style.display = 'block'
				// button3.style.marginLeft = 'auto'
				// button3.style.marginRight = 'auto'
				// button3.classList.add('void-settings-watermark-button')

				// const label3 = new KeybindingLabel(button3, OS, { renderUnboundKeybindings: true, ...defaultKeybindingLabelStyles });
				// if (keys3)
				// 	label3.set(keys3);
				// button3.onclick = () => {
				// 	this.commandService.executeCommand(VOID_OPEN_SETTINGS_ACTION_ID)
				// }
				// this.currentDisposables.add(label3);

			}

		};

		update();
		this.transientDisposables.add(this.keybindingService.onDidUpdateKeybindings(update));
	}

	private clear(): void {
		clearNode(this.shortcuts);
		this.transientDisposables.clear();
	}

	override dispose(): void {
		super.dispose();
		this.clear();
		this.currentDisposables.forEach(label => label.dispose());
	}
}

registerColor('editorWatermark.foreground', { dark: transparent(editorForeground, 0.6), light: transparent(editorForeground, 0.68), hcDark: editorForeground, hcLight: editorForeground }, localize('editorLineHighlight', 'Foreground color for the labels in the editor watermark.'));



// /*---------------------------------------------------------------------------------------------
//  *  Copyright (c) Microsoft Corporation. All rights reserved.
//  *  Licensed under the MIT License. See License.txt in the project root for license information.
//  *--------------------------------------------------------------------------------------------*/

// import { $, append, clearNode, h } from '../../../../base/browser/dom.js';
// import { KeybindingLabel } from '../../../../base/browser/ui/keybindingLabel/keybindingLabel.js';
// import { coalesce, shuffle } from '../../../../base/common/arrays.js';
// import { Disposable, DisposableStore } from '../../../../base/common/lifecycle.js';
// import { isMacintosh, isWeb, OS } from '../../../../base/common/platform.js';
// import { localize } from '../../../../nls.js';
// import { CommandsRegistry } from '../../../../platform/commands/common/commands.js';
// import { IConfigurationService } from '../../../../platform/configuration/common/configuration.js';
// import { ContextKeyExpr, ContextKeyExpression, IContextKeyService } from '../../../../platform/contextkey/common/contextkey.js';
// import { IKeybindingService } from '../../../../platform/keybinding/common/keybinding.js';
// import { IStorageService, StorageScope, StorageTarget, WillSaveStateReason } from '../../../../platform/storage/common/storage.js';
// import { defaultKeybindingLabelStyles } from '../../../../platform/theme/browser/defaultStyles.js';
// import { editorForeground, registerColor, transparent } from '../../../../platform/theme/common/colorRegistry.js';
// import { IWorkspaceContextService, WorkbenchState } from '../../../../platform/workspace/common/workspace.js';

// interface WatermarkEntry {
// 	readonly id: string;
// 	readonly text: string;
// 	readonly when?: {
// 		native?: ContextKeyExpression;
// 		web?: ContextKeyExpression;
// 	};
// }

// const showCommands: WatermarkEntry = { text: localize('watermark.showCommands', "Show All Commands"), id: 'workbench.action.showCommands' };
// const gotoFile: WatermarkEntry = { text: localize('watermark.quickAccess', "Go to File"), id: 'workbench.action.quickOpen' };
// const openFile: WatermarkEntry = { text: localize('watermark.openFile', "Open File"), id: 'workbench.action.files.openFile' };
// const openFolder: WatermarkEntry = { text: localize('watermark.openFolder', "Open Folder"), id: 'workbench.action.files.openFolder' };
// const openFileOrFolder: WatermarkEntry = { text: localize('watermark.openFileFolder', "Open File or Folder"), id: 'workbench.action.files.openFileFolder' };
// const openRecent: WatermarkEntry = { text: localize('watermark.openRecent', "Open Recent"), id: 'workbench.action.openRecent' };
// const newUntitledFile: WatermarkEntry = { text: localize('watermark.newUntitledFile', "New Untitled Text File"), id: 'workbench.action.files.newUntitledFile' };
// const findInFiles: WatermarkEntry = { text: localize('watermark.findInFiles', "Find in Files"), id: 'workbench.action.findInFiles' };
// const toggleTerminal: WatermarkEntry = { text: localize({ key: 'watermark.toggleTerminal', comment: ['toggle is a verb here'] }, "Toggle Terminal"), id: 'workbench.action.terminal.toggleTerminal', when: { web: ContextKeyExpr.equals('terminalProcessSupported', true) } };
// const startDebugging: WatermarkEntry = { text: localize('watermark.startDebugging', "Start Debugging"), id: 'workbench.action.debug.start', when: { web: ContextKeyExpr.equals('terminalProcessSupported', true) } };
// const openSettings: WatermarkEntry = { text: localize('watermark.openSettings', "Open Settings"), id: 'workbench.action.openSettings' };

// const showCopilot = ContextKeyExpr.or(ContextKeyExpr.equals('chatSetupHidden', false), ContextKeyExpr.equals('chatSetupInstalled', true));
// const openChat: WatermarkEntry = { text: localize('watermark.openChat', "Open Chat"), id: 'workbench.action.chat.open', when: { native: showCopilot, web: showCopilot } };

// const emptyWindowEntries: WatermarkEntry[] = coalesce([
// 	showCommands,
// 	...(isMacintosh && !isWeb ? [openFileOrFolder] : [openFile, openFolder]),
// 	openRecent,
// 	isMacintosh && !isWeb ? newUntitledFile : undefined, // fill in one more on macOS to get to 5 entries
// 	openChat
// ]);

// const randomEmptyWindowEntries: WatermarkEntry[] = [
// 	/* Nothing yet */
// ];

// const workspaceEntries: WatermarkEntry[] = [
// 	showCommands,
// 	gotoFile,
// 	openChat
// ];

// const randomWorkspaceEntries: WatermarkEntry[] = [
// 	findInFiles,
// 	startDebugging,
// 	toggleTerminal,
// 	openSettings,
// ];

// export class EditorGroupWatermark extends Disposable {

// 	private static readonly CACHED_WHEN = 'editorGroupWatermark.whenConditions';

// 	private readonly cachedWhen: { [when: string]: boolean };

// 	private readonly shortcuts: HTMLElement;
// 	private readonly transientDisposables = this._register(new DisposableStore());
// 	private readonly keybindingLabels = this._register(new DisposableStore());

// 	private enabled = false;
// 	private workbenchState: WorkbenchState;

// 	constructor(
// 		container: HTMLElement,
// 		@IKeybindingService private readonly keybindingService: IKeybindingService,
// 		@IWorkspaceContextService private readonly contextService: IWorkspaceContextService,
// 		@IContextKeyService private readonly contextKeyService: IContextKeyService,
// 		@IConfigurationService private readonly configurationService: IConfigurationService,
// 		@IStorageService private readonly storageService: IStorageService
// 	) {
// 		super();

// 		this.cachedWhen = this.storageService.getObject(EditorGroupWatermark.CACHED_WHEN, StorageScope.PROFILE, Object.create(null));
// 		this.workbenchState = this.contextService.getWorkbenchState();

// 		const elements = h('.editor-group-watermark', [
// 			h('.letterpress'),
// 			h('.shortcuts@shortcuts'),
// 		]);

// 		append(container, elements.root);
// 		this.shortcuts = elements.shortcuts;

// 		this.registerListeners();

// 		this.render();
// 	}

// 	private registerListeners(): void {
// 		this._register(this.configurationService.onDidChangeConfiguration(e => {
// 			if (e.affectsConfiguration('workbench.tips.enabled') && this.enabled !== this.configurationService.getValue<boolean>('workbench.tips.enabled')) {
// 				this.render();
// 			}
// 		}));

// 		this._register(this.contextService.onDidChangeWorkbenchState(workbenchState => {
// 			if (this.workbenchState !== workbenchState) {
// 				this.workbenchState = workbenchState;
// 				this.render();
// 			}
// 		}));

// 		this._register(this.storageService.onWillSaveState(e => {
// 			if (e.reason === WillSaveStateReason.SHUTDOWN) {
// 				const entries = [...emptyWindowEntries, ...randomEmptyWindowEntries, ...workspaceEntries, ...randomWorkspaceEntries];
// 				for (const entry of entries) {
// 					const when = isWeb ? entry.when?.web : entry.when?.native;
// 					if (when) {
// 						this.cachedWhen[entry.id] = this.contextKeyService.contextMatchesRules(when);
// 					}
// 				}

// 				this.storageService.store(EditorGroupWatermark.CACHED_WHEN, JSON.stringify(this.cachedWhen), StorageScope.PROFILE, StorageTarget.MACHINE);
// 			}
// 		}));
// 	}

// 	private render(): void {
// 		this.enabled = this.configurationService.getValue<boolean>('workbench.tips.enabled');

// 		clearNode(this.shortcuts);
// 		this.transientDisposables.clear();

// 		if (!this.enabled) {
// 			return;
// 		}

// 		const fixedEntries = this.filterEntries(this.workbenchState !== WorkbenchState.EMPTY ? workspaceEntries : emptyWindowEntries, false /* not shuffled */);
// 		const randomEntries = this.filterEntries(this.workbenchState !== WorkbenchState.EMPTY ? randomWorkspaceEntries : randomEmptyWindowEntries, true /* shuffled */).slice(0, Math.max(0, 5 - fixedEntries.length));
// 		const entries = [...fixedEntries, ...randomEntries];

// 		const box = append(this.shortcuts, $('.watermark-box'));

// 		const update = () => {
// 			clearNode(box);
// 			this.keybindingLabels.clear();

// 			for (const entry of entries) {
// 				const keys = this.keybindingService.lookupKeybinding(entry.id);
// 				if (!keys) {
// 					continue;
// 				}

// 				const dl = append(box, $('dl'));
// 				const dt = append(dl, $('dt'));
// 				dt.textContent = entry.text;

// 				const dd = append(dl, $('dd'));

// 				const label = this.keybindingLabels.add(new KeybindingLabel(dd, OS, { renderUnboundKeybindings: true, ...defaultKeybindingLabelStyles }));
// 				label.set(keys);
// 			}
// 		};

// 		update();
// 		this.transientDisposables.add(this.keybindingService.onDidUpdateKeybindings(update));
// 	}

// 	private filterEntries(entries: WatermarkEntry[], shuffleEntries: boolean): WatermarkEntry[] {
// 		const filteredEntries = entries
// 			.filter(entry => (isWeb && !entry.when?.web) || (!isWeb && !entry.when?.native) || this.cachedWhen[entry.id])
// 			.filter(entry => !!CommandsRegistry.getCommand(entry.id))
// 			.filter(entry => !!this.keybindingService.lookupKeybinding(entry.id));

// 		if (shuffleEntries) {
// 			shuffle(filteredEntries);
// 		}

// 		return filteredEntries;
// 	}
// }

// registerColor('editorWatermark.foreground', { dark: transparent(editorForeground, 0.6), light: transparent(editorForeground, 0.68), hcDark: editorForeground, hcLight: editorForeground }, localize('editorLineHighlight', 'Foreground color for the labels in the editor watermark.'));
