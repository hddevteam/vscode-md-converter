import * as path from 'path';

export interface OoxmlRelationship {
  id: string;
  type: string;
  target: string;
  targetMode?: string;
}

export function parseOoxmlRelationships(xml: string): Map<string, OoxmlRelationship> {
  const relationships = new Map<string, OoxmlRelationship>();
  const relationshipTags = xml.matchAll(/<(?:[\w.-]+:)?Relationship\b([^>]*)\/?>/g);

  for (const match of relationshipTags) {
    const attributes = parseXmlAttributes(match[1]);
    if (attributes.Id && attributes.Target) {
      relationships.set(attributes.Id, {
        id: attributes.Id,
        type: attributes.Type || '',
        target: attributes.Target,
        targetMode: attributes.TargetMode
      });
    }
  }

  return relationships;
}

export function resolveOoxmlPartPath(sourcePart: string, target: string): string | undefined {
  const normalizedTarget = target.replace(/\\/g, '/');
  const resolved = normalizedTarget.startsWith('/')
    ? path.posix.normalize(normalizedTarget.slice(1))
    : path.posix.normalize(path.posix.join(path.posix.dirname(sourcePart), normalizedTarget));

  if (!resolved || resolved === '..' || resolved.startsWith('../') || path.posix.isAbsolute(resolved)) {
    return undefined;
  }

  return resolved;
}

export function ooxmlRelationshipsPartPath(sourcePart: string): string {
  return path.posix.join(
    path.posix.dirname(sourcePart),
    '_rels',
    `${path.posix.basename(sourcePart)}.rels`
  );
}

export function markdownAssetPath(markdownPath: string, assetPath: string): string {
  return path.relative(path.dirname(markdownPath), assetPath)
    .split(path.sep)
    .map(segment => encodeURIComponent(segment))
    .join('/');
}

export function getImageFileExtension(partPath: string, data?: Buffer): string {
  const extension = path.posix.extname(partPath).toLowerCase();
  if (/^\.(?:png|jpe?g|gif|bmp|svg|tiff?|jp2|webp)$/.test(extension)) {
    return extension === '.jpeg' ? '.jpg' : extension;
  }

  if (data) {
    if (data.length >= 8 && data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
      return '.png';
    }
    if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
      return '.jpg';
    }
    if (data.length >= 6 && /^GIF8[79]a$/.test(data.toString('ascii', 0, 6))) {
      return '.gif';
    }
    if (data.length >= 2 && data.toString('ascii', 0, 2) === 'BM') {
      return '.bmp';
    }
  }

  return '.bin';
}

export function escapeMarkdownAltText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\]/g, '\\]').replace(/[\r\n]+/g, ' ');
}

export function decodeXmlAttribute(value: string): string {
  const namedEntities: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'"
  };

  return value.replace(/&(#x?[0-9a-f]+|\w+);/gi, (match, entity: string) => {
    const normalized = entity.toLowerCase();
    if (normalized.startsWith('#x')) {
      const codePoint = parseInt(normalized.slice(2), 16);
      return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
    }
    if (normalized.startsWith('#')) {
      const codePoint = parseInt(normalized.slice(1), 10);
      return Number.isNaN(codePoint) ? match : String.fromCodePoint(codePoint);
    }
    return namedEntities[normalized] || match;
  });
}

export function parseXmlAttributes(attributesText: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  const attributeMatches = attributesText.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g);

  for (const match of attributeMatches) {
    attributes[match[1]] = decodeXmlAttribute(match[2] ?? match[3] ?? '');
  }

  return attributes;
}

export function getXmlElementText(xml: string, elementName: string): string | undefined {
  const escapedName = elementName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = xml.match(new RegExp(`<(?:[\\w.-]+:)?${escapedName}\\b[^>]*>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?${escapedName}\\s*>`, 'i'));
  return match ? decodeXmlAttribute(match[1].trim()) : undefined;
}
