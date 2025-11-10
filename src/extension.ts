import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export function activate(context: vscode.ExtensionContext) {
  const disposable = vscode.commands.registerCommand('folderStructure.create', async () => {
    try {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showErrorMessage('❌ Please open the Markdown file with the folder structure.');
        return;
      }

      const text = editor.document.getText().trim();
      if (!text) {
        vscode.window.showErrorMessage('❌ The structure file is empty.');
        return;
      }

      // ✅ Robust way to get workspace or prompt the user
      let rootPath: string | undefined;

      const workspaceFolders = vscode.workspace.workspaceFolders;
      if (workspaceFolders && workspaceFolders.length > 0) {
        // Sometimes VS Code gives URI objects directly; handle gracefully
        const uri = workspaceFolders[0].uri;
        if (uri && uri.fsPath) {
          rootPath = uri.fsPath;
        }
      }

      // ✅ If still undefined, manually ask the user
      if (!rootPath) {
        const selected = await vscode.window.showOpenDialog({
          canSelectFolders: true,
          canSelectFiles: false,
          canSelectMany: false,
          openLabel: 'Select root folder to create structure',
        });

        if (!selected || selected.length === 0) {
          vscode.window.showErrorMessage('❌ No folder selected.');
          return;
        }

        rootPath = selected[0].fsPath;
      }

      if (!rootPath) {
        vscode.window.showErrorMessage('❌ Root path could not be determined.');
        return;
      }

      // 🧩 Parse the Markdown structure
      const lines = text.split('\n');
      const stack: string[] = [rootPath];

      for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        const depth = (line.match(/├──|│|└──/g) || []).length;
        const clean = line.replace(/(├──|└──|\|)/g, '').trim();

        const [fileOrFolder, ...commentParts] = clean.split('#');
        const fileName = fileOrFolder.trim();
        if (!fileName) continue;

        const isFile = fileName.includes('.');

        // Adjust current depth
        stack.length = depth + 1;
        const parentDir = stack[stack.length - 1];
        const fullPath = path.join(parentDir, fileName);

        if (isFile) {
          const comment = commentParts.join('#').trim();
          fs.writeFileSync(fullPath, comment ? `# ${comment}\n` : '');
        } else {
          if (!fs.existsSync(fullPath)) {
            fs.mkdirSync(fullPath, { recursive: true });
          }
          stack.push(fullPath);
        }
      }

      vscode.window.showInformationMessage('✅ Folder structure created successfully!');
    } catch (err: any) {
      vscode.window.showErrorMessage(`❌ Error: ${err.message}`);
      console.error('Extension error:', err);
    }
  });

  context.subscriptions.push(disposable);
}

export function deactivate() {}
