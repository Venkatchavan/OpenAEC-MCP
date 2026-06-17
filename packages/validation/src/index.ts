import { randomUUID } from 'node:crypto';
import type { AecObject, DocumentInfo, ValidationFinding, ValidationReport } from '@open-aec/contracts';

export interface ValidationRule {
  id: string;
  version: string;
  name: string;
  enabled: boolean;
  jurisdiction: string | null;
  advisory: boolean;
  evaluate(document: DocumentInfo, objects: AecObject[]): ValidationFinding[];
}

export const defaultRules: ValidationRule[] = [
  {
    id: 'AEC-COMMON-CRS-001',
    version: '1.0.0',
    name: 'Missing coordinate reference system',
    enabled: true,
    jurisdiction: null,
    advisory: true,
    evaluate(document) {
      return document.coordinateSystem === null ? [{
        ruleId: this.id,
        ruleVersion: this.version,
        severity: 'info',
        advisory: true,
        message: 'The document has no assigned coordinate reference system; coordinates are document-local.',
        objectIds: [],
        jurisdiction: null,
        units: document.units.length
      }] : [];
    }
  },
  {
    id: 'AEC-COMMON-ZERO-LENGTH-001',
    version: '1.0.0',
    name: 'Zero-length geometry',
    enabled: true,
    jurisdiction: null,
    advisory: true,
    evaluate(_document, objects) {
      const ids = objects.filter((object) => object.geometrySummary?.includes('length=0') === true).map((object) => object.objectId);
      return ids.length === 0 ? [] : [{
        ruleId: this.id,
        ruleVersion: this.version,
        severity: 'warning',
        advisory: true,
        message: 'Zero-length geometry was detected.',
        objectIds: ids,
        jurisdiction: null,
        units: null
      }];
    }
  }
];

export class ValidationEngine {
  constructor(private readonly rules: ValidationRule[] = defaultRules) {}

  run(document: DocumentInfo, objects: AecObject[]): ValidationReport {
    return {
      reportId: randomUUID(),
      documentId: document.documentId,
      revision: document.revision,
      createdAt: new Date().toISOString(),
      findings: this.rules.filter((rule) => rule.enabled).flatMap((rule) => rule.evaluate(document, objects)),
      disclaimer: 'AI-assisted and automated engineering checks are advisory unless formally configured. A qualified professional must review and approve engineering output.'
    };
  }
}

