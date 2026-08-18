// Kursor Studio - status bar VRAM guard, checkpoints, plain-English agent.
// Plain JS on purpose: no build step, installs by folder copy.

const vscode = require('vscode');
const cp = require('child_process');
const path = require('path');
const fs = require('fs');

let webviewPanel, gpuItem, profileItem, panicItem, checkpointItem, askItem;
let lastState = { free: -1, total: 0, profile: '?'};

function kursorRoot() {
  const cfg = vscode.workspace.getConfiguration('kursor').get('kursorRoot');
  return cfg || 'C:\Users\sauce\Documents\Kursor';
}
function script(name) { return path.join(kursorRoot(), 'scripts', name); }

function runPsDetached(file, args) {
  const p = cp.spawn('powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', file].concat(args || []),
    { detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore']
  }
  p.unref();
  return p;
}

function checkVRAMUsage() {
  const psScript = script('check_vram.ps1');
  runPsDetached(psScript, []).on('close', (code) => {
    if (code === 0) {
      // Update the status bar or webview with VRAM usage data
      vscode.window.setStatusBarMessage('VRAM Usage: ' + lastState.total);
    } else {
      vscode.window.setStatusBarMessage('Failed to check VRAM usage');
    }
  });
}

function activate(context) {
  const disposable = vscode.commands.registerCommand('kursor.checkVRAM', checkVRAMUsage);
  context.subscriptions.push(disposable);

  webviewPanel = vscode.window.createWebviewPanel(
    'kursorVRAM',
    'Kursor VRAM Monitor',
    vscode.ViewColumn.One,
    {
      enableScripts: true,
      retainContextWhenHidden: true
    }
  );

  gpuItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  gpuItem.text = 'GPU Usage: ?';
  gpuItem.show();

  profileItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 200);
  profileItem.text = 'Profile: ?';
  profileItem.show();

  panicItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 300);
  panicItem.text = 'Panic: ?';
  panicItem.show();

  checkpointItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 400);
  checkpointItem.text = 'Checkpoint: ?';
  checkpointItem.show();

  askItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 500);
  askItem.text = 'Ask: ?';
  askItem.show();

  setInterval(checkVRAMUsage, 5000);
}

function deactivate() {
  webviewPanel.dispose();
  gpuItem.dispose();
  profileItem.dispose();
  panicItem.dispose();
  checkpointItem.dispose();
  askItem.dispose();
}

module.exports = { activate, deactivate };
