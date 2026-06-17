# Adapter compatibility strategy

Support is capability-based, not inferred from a product name. At connection time an adapter reports application, application version, plugin version, and granular boolean flags. The server registers a tool only when all required flags are true. A false or absent flag means the tool is unavailable.

| Adapter | Language/runtime | Phase | Current status |
|---|---|---:|---|
| AutoCAD | C#; host-supported .NET target with shared .NET 8 components where compatible | 2 | Not implemented; no capabilities advertised |
| Civil 3D | C#; Civil 3D managed public APIs | 3 | Not implemented; no capabilities advertised |
| Revit | C#; external-event/main-thread transaction pattern | 4 | Not implemented; no capabilities advertised |
| QGIS | Python; PyQGIS | 4 | Not implemented; no capabilities advertised |
| FreeCAD | Python; FreeCAD workbench/add-on APIs | 4 | Not implemented; no capabilities advertised |
| APS | TypeScript; officially documented HTTPS APIs/scopes | 5 | Not implemented; no capabilities advertised |
| Synthetic | TypeScript; in-memory | 1 | Implemented for CI, not a production CAD adapter |

Every adapter phase starts by recording official documentation links, supported host versions, build targets, thread/transaction constraints, and unavailable APIs. Compatibility must be proven by compilation plus a runtime handshake and contract suite. When an API is missing, the adapter returns `CAPABILITY_NOT_SUPPORTED` with the missing flag and a supported alternative. No tool silently falls back to UI automation or command execution.

Future BricsCAD, ZWCAD, GstarCAD, OpenRoads, MicroStation, Tekla, ArcGIS Pro, Rhino, BlenderBIM, and IFC/OpenBIM adapters use the same contract and cannot add vendor concepts to the MCP core.

