# Resources

| URI | Content |
|---|---|
| `aec://applications` | Connected application and adapter health |
| `aec://documents` | Bounded open-document metadata |
| `aec://documents/{documentId}` | Metadata for one stable document ID |
| `aec://documents/{documentId}/validation/latest` | Latest in-memory validation report after `aec.validation.run` |
| `aec://capabilities` | Application/plugin versions and verified capability flags |
| `aec://standards` | Current validation-standard posture; advisory and jurisdiction-neutral by default |
| `aec://audit/history` | Recent redacted operation audit events |

Resources are read-only. Later adapters extend document subresources only when bounded queries and required host capabilities exist.

