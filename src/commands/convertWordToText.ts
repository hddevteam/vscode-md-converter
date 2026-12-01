import * as vscode from 'vscode';
import * as path from 'path';
import { PlainTextConverter } from '../converters/plainText';
import { UIUtils } from '../ui/uiUtils';
import { I18n } from '../i18n';

export async function convertWordToText(uri?: vscode.Uri): Promise<void> {
  try {
    if (!uri) {
      const fileUris = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: {
          [I18n.t('fileTypes.wordDocuments')]: ['docx', 'doc']
        },
        title: I18n.t('commands.convertWordToText')
      });

      if (!fileUris?.length) {
        return;
      }

      uri = fileUris[0];
    }

    const filePath = uri.fsPath;
    const fileName = path.basename(filePath);

    if (path.extname(filePath).toLowerCase() === '.doc') {
      const action = await vscode.window.showWarningMessage(
        I18n.t('word.docFormatNotice'),
        { detail: I18n.t('word.docFormatDetail') },
        I18n.t('word.openInWord'),
        I18n.t('word.continueAnyway')
      );

      if (action === I18n.t('word.openInWord')) {
        await vscode.commands.executeCommand('vscode.open', uri);
        return;
      }

      if (action !== I18n.t('word.continueAnyway')) {
        return;
      }
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: `${I18n.t('commands.convertWordToText')}: ${fileName}`,
        cancellable: false
      },
      async progress => {
        progress.report({ increment: 0, message: I18n.t('progress.processing') });
        const result = await PlainTextConverter.convertWord(filePath);
        progress.report({ increment: 100, message: I18n.t('progress.complete') });

        if (result.success && result.outputPath) {
          UIUtils.showConversionResultNotification(result);
        } else {
          UIUtils.showError(
            I18n.t('error.conversionFailed', fileName),
            new Error(result.error || I18n.t('error.unknownError'))
          );
        }
      }
    );
  } catch (error) {
    UIUtils.showError(
      I18n.t('error.conversionFailed', I18n.t('fileTypes.wordDocuments')),
      error instanceof Error ? error : new Error(String(error))
    );
  }
}
