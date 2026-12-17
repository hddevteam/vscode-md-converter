import * as vscode from 'vscode';
import * as path from 'path';
import { PdfToMarkdownConverter } from '../converters/pdfToMarkdown';
import { UIUtils } from '../ui/uiUtils';
import { I18n } from '../i18n';

export async function convertPdfToMarkdown(uri?: vscode.Uri): Promise<void> {
  try {
    if (!uri) {
      const fileUris = await vscode.window.showOpenDialog({
        canSelectMany: false,
        filters: {
          [I18n.t('fileTypes.pdfDocuments')]: ['pdf']
        },
        title: I18n.t('commands.convertPdfToMarkdown')
      });

      if (!fileUris || fileUris.length === 0) {
        return;
      }

      uri = fileUris[0];
    }

    const filePath = uri.fsPath;
    const fileName = path.basename(filePath);

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: `${I18n.t('commands.convertPdfToMarkdown')}: ${fileName}`,
        cancellable: false
      },
      async progress => {
        progress.report({ increment: 10, message: I18n.t('progress.processing') });
        const result = await PdfToMarkdownConverter.convert(filePath);
        progress.report({ increment: 90, message: I18n.t('progress.complete') });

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
      I18n.t('error.conversionFailed', ''),
      error instanceof Error ? error : new Error(String(error))
    );
  }
}
