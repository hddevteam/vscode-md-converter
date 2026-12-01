import * as assert from 'assert';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import { PlainTextConverter } from '../converters/plainText';

suite('PlainTextConverter.markdownToPlainText', () => {
  test('removes block and inline Markdown formatting', () => {
    const markdown = [
      '# Project Notes',
      '',
      '> A **bold** idea with _emphasis_ and `code`.',
      '',
      '- First item',
      '1. Second item',
      '- [x] Completed item',
      '',
      '---'
    ].join('\n');

    assert.strictEqual(
      PlainTextConverter.markdownToPlainText(markdown),
      [
        'Project Notes',
        '',
        'A bold idea with emphasis and code.',
        '',
        'First item',
        'Second item',
        'Completed item'
      ].join('\n')
    );
  });

  test('preserves link labels and image alt text without markup', () => {
    const markdown = 'Read [the guide](https://example.com/Guide_(v2) "Guide") and ![diagram](diagram.png).';

    assert.strictEqual(
      PlainTextConverter.markdownToPlainText(markdown),
      'Read the guide and diagram.'
    );
  });

  test('separates embedded HTML blocks and list items', () => {
    const markdown = '<p>First paragraph</p><ul><li>One</li><li><strong>Two</strong></li></ul>';

    assert.strictEqual(
      PlainTextConverter.markdownToPlainText(markdown),
      'First paragraph\nOne\nTwo'
    );
  });

  test('converts Markdown tables to tab-separated plain text', () => {
    const markdown = [
      '| Name | Description |',
      '| --- | --- |',
      '| Alpha | First \\| value |',
      '| Beta | **Second** |'
    ].join('\n');

    assert.strictEqual(
      PlainTextConverter.markdownToPlainText(markdown),
      [
        'Name\tDescription',
        'Alpha\tFirst | value',
        'Beta\tSecond'
      ].join('\n')
    );
  });

  test('keeps code block content while removing fence metadata', () => {
    const markdown = '```ts\nconst value_name = "**literal**";\n```';

    assert.strictEqual(
      PlainTextConverter.markdownToPlainText(markdown),
      'const value_name = "**literal**";'
    );
  });

  test('decodes HTML entities and preserves escaped identifiers', () => {
    const markdown = 'Use `user_id` &amp; file\\_name.md.\n<br>Next line';

    assert.strictEqual(
      PlainTextConverter.markdownToPlainText(markdown),
      'Use user_id & file_name.md.\nNext line'
    );
  });

  test('writes cleaned Markdown to a text file', async () => {
    const testDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'plain-text-markdown-'));

    try {
      const inputPath = path.join(testDirectory, 'notes.md');
      await fs.writeFile(inputPath, '# Notes\n\nThis is **ready** for sharing.', 'utf8');

      const result = await PlainTextConverter.convertMarkdown(inputPath, {
        outputDirectory: testDirectory
      });

      assert.strictEqual(result.success, true);
      assert.ok(result.outputPath);
      assert.strictEqual(
        await fs.readFile(result.outputPath!, 'utf8'),
        'Notes\n\nThis is ready for sharing.'
      );
    } finally {
      await fs.rm(testDirectory, { recursive: true });
    }
  });

  test('extracts Word document text to a text file', async () => {
    const testDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'plain-text-word-'));

    try {
      const inputPath = path.join(testDirectory, 'notes.docx');
      const document = new Document({
        sections: [{
          children: [
            new Paragraph({
              children: [
                new TextRun({ text: 'Word content', bold: true }),
                new TextRun(' ready for AI.')
              ]
            })
          ]
        }]
      });
      await fs.writeFile(inputPath, await Packer.toBuffer(document));

      const result = await PlainTextConverter.convertWord(inputPath, {
        outputDirectory: testDirectory
      });

      assert.strictEqual(result.success, true);
      assert.ok(result.outputPath);
      assert.match(
        await fs.readFile(result.outputPath!, 'utf8'),
        /Word content ready for AI\./
      );
    } finally {
      await fs.rm(testDirectory, { recursive: true });
    }
  });
});
