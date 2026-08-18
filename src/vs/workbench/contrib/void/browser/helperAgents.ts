/*---------------------------------------------------------------------------------------------
 *  Kursor helper-agent sprite animator.
 *  Sheets are 2814x1536, a 3x2 grid => 6 frames of 938x768.
 *  Frame index map (row-major): 0..5. Roles pick which frames to play.
 *-------------------------------------------------------------------------------------------*/

export type AgentRole = 'greeter' | 'eco' | 'boost';

interface AgentDef {
	sheet: string;        // filename under media/HelperSpriteSheets/
	label: string;
	idle: number[];       // frames to loop when just sitting there
	greet: number[];      // frames for the entrance animation
	fps: number;
}

const SHEET_W = 2814, SHEET_H = 1536;
const COLS = 3, ROWS = 2;
export const FRAME_W = SHEET_W / COLS;   // 938
export const FRAME_H = SHEET_H / ROWS;   // 768

// Frame legend (as generated): 0 wave, 1 point, 2 idea/think, 3 confident,
// 4 max-effort, 5 calm glow. Roles animate different subsets for personality.
export const AGENTS: Record<AgentRole, AgentDef> = {
	greeter: { // Mr. No-Stapley — teaches on first launch
		sheet: 'MrNoStapley_SpriteSheet.png',
		label: 'Mr. No-Stapley',
		greet: [0, 4, 0],            // wave, jump, wave
		idle: [3, 2, 3, 4],          // point-ish / think / excited loop
		fps: 3,
	},
	eco: { // Office plant — mellow ambient during ECO
		sheet: 'OfficePlant_SpriteSheet.png',
		label: 'Sprout',
		greet: [0, 5],               // gentle wave -> sway
		idle: [5, 3, 5, 1],          // slow calm sway loop
		fps: 2,
	},
	boost: { // Genius — periodic during BOOST
		sheet: 'Genius_SpriteSheet.png',
		label: 'The Genius',
		greet: [0, 2],               // wave -> idea spark
		idle: [4, 2, 4, 3],          // crackling / idea / smug — high energy
		fps: 4,
	},
};

/**
 * Builds a comic speech bubble (rounded box + tail) that points left toward
 * the agent sitting to its left. Returns { el, setText } so callers update it live.
 */
export function makeSpeechBubble(): { el: HTMLElement; setText: (s: string) => void } {
	const wrap = document.createElement('div');
	wrap.style.position = 'relative';
	wrap.style.maxWidth = '300px';
	wrap.style.padding = '10px 14px';
	wrap.style.borderRadius = '14px';
	wrap.style.border = '1.5px solid var(--vscode-focusBorder, rgba(120,160,255,0.6))';
	wrap.style.background = 'var(--vscode-editorWidget-background, rgba(40,40,48,0.96))';
	wrap.style.color = 'var(--vscode-foreground, #eee)';
	wrap.style.fontSize = '13px';
	wrap.style.lineHeight = '1.5';
	wrap.style.boxShadow = '0 2px 10px rgba(0,0,0,0.25)';

	// tail: two stacked triangles (border + fill) pointing left
	const mkTail = (color: string, offset: number) => {
		const t = document.createElement('div');
		t.style.position = 'absolute';
		t.style.left = `${-10 + offset}px`;
		t.style.top = '18px';
		t.style.width = '0';
		t.style.height = '0';
		t.style.borderTop = '8px solid transparent';
		t.style.borderBottom = '8px solid transparent';
		t.style.borderRight = `10px solid ${color}`;
		return t;
	};
	wrap.appendChild(mkTail('var(--vscode-focusBorder, rgba(120,160,255,0.6))', 0));
	wrap.appendChild(mkTail('var(--vscode-editorWidget-background, rgba(40,40,48,0.96))', 1.5));

	const textEl = document.createElement('span');
	wrap.appendChild(textEl);
	return { el: wrap, setText: (s: string) => { textEl.textContent = s; } };
}

/**
 * Mounts an animated agent into `host`. Returns a disposer.
 * Pure DOM + background-position stepping; no deps, no build step.
 */
export function mountAgentSprite(
	host: HTMLElement,
	role: AgentRole,
	mediaRoot: string,            // resolved URL to media/HelperSpriteSheets/
	opts: { size?: number; playGreetThenIdle?: boolean } = {}
): () => void {
	const def = AGENTS[role];
	const size = opts.size ?? 96;
	const scale = size / FRAME_W;

	const el = document.createElement('div');
	el.setAttribute('role', 'img');
	el.setAttribute('aria-label', def.label);
	el.style.width = `${size}px`;
	el.style.height = `${FRAME_H * scale}px`;
	el.style.backgroundImage = `url("${mediaRoot}${def.sheet}")`;
	el.style.backgroundRepeat = 'no-repeat';
	el.style.backgroundSize = `${SHEET_W * scale}px ${SHEET_H * scale}px`;
	el.style.imageRendering = 'auto';
	el.style.flexShrink = '0';
	host.appendChild(el);

	const showFrame = (i: number) => {
		const col = i % COLS, row = Math.floor(i / COLS);
		el.style.backgroundPosition = `-${col * FRAME_W * scale}px -${row * FRAME_H * scale}px`;
	};

	let timer: ReturnType<typeof setTimeout> | null = null;
	const run = (frames: number[], loop: boolean, thenIdle: boolean) => {
		let k = 0;
		const tick = () => {
			showFrame(frames[k % frames.length]);
			k++;
			if (!loop && k >= frames.length) {
				if (thenIdle) { run(def.idle, true, false); }
				return;
			}
			timer = setTimeout(tick, 1000 / def.fps);
		};
		tick();
	};

	if (opts.playGreetThenIdle ?? true) {
		run(def.greet, false, true);
	} else {
		run(def.idle, true, false);
	}

	return () => { if (timer) { clearTimeout(timer); } el.remove(); };
}
