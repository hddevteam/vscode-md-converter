declare module 'mammoth' {
  export interface MammothImage {
    contentType: string;
    altText?: string;
    read(): Promise<Buffer>;
    read(encoding: string): Promise<string>;
    readAsArrayBuffer(): Promise<ArrayBuffer>;
    readAsBase64String(): Promise<string>;
    readAsBuffer(): Promise<Buffer>;
  }

  export interface ImageAttributes {
    src: string;
  }

  export type ImageConverter = (
    image: MammothImage,
    messages: Array<{ type: string; message: string; error?: Error }>
  ) => Promise<unknown[]> | unknown[];

  export interface MammothOptions {
    styleMap?: string;
    includeDefaultStyleMap?: boolean;
    includeEmbeddedStyleMap?: boolean;
    ignoreEmptyParagraphs?: boolean;
    convertImage?: ImageConverter;
    idPrefix?: string;
    transformDocument?: (document: any) => any;
  }

  export interface MammothImages {
    imgElement: (
      convertImage: (image: MammothImage) => Promise<ImageAttributes> | ImageAttributes
    ) => ImageConverter;
  }

  export interface MammothResult {
    value: string;
    messages: Array<{
      type: string;
      message: string;
      error?: Error;
    }>;
  }

  export const images: MammothImages;

  export function convertToHtml(input: any, options?: MammothOptions): Promise<MammothResult>;
  export function convertToMarkdown(input: any, options?: MammothOptions): Promise<MammothResult>;
  export function extractRawText(input: any): Promise<MammothResult>;
}
