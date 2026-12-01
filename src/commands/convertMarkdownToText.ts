import * as vscode from 'vscode';
import * as path from 'path';
import { PlainTextConverter } from '../converters/plainText';
import { UIUtils } from '../ui/uiUtils';
import { I18n } from '../i18n';

export async function convertMarkdownToText(uri?: vscode.Uri): Promise<void> {
  try {
    if (!uri) {
      const fileUris = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: {
          [I18n.t('fileTypes.markdownFiles')]: ['md', 'markdown']
        },
        title: I18n.t('commands.convertMarkdownToText')
      });

      if (!fileUris?.length) {
        return;
      }

      uri = fileUris[0];
    }

    const fileName = path.basename(uri.fsPath);
    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: `${I18n.t('commands.convertMarkdownToText')}: ${fileName}`,
        cancellable: false
      },
      async progress => {
        progress.report({ increment: 0, message: I18n.t('progress.processing') });
        const result = await PlainTextConverter.convertMarkdown(uri!.fsPath);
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
      I18n.t('error.conversionFailed', I18n.t('fileTypes.markdownFiles')),
      error instanceof Error ? error : new Error(String(error))
    );
  }
}
