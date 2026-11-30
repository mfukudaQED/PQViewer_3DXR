---
name: pqviewer-3dxr
description: Local scientific visualization using PQViewer command and recipe APIs.
---
# PQViewer automation
Read [the automation guide](docs/guides/automation.ja.md) and [scientific recipes](docs/guides/recipes/usage.ja.md).
Use list, describe and inspect to discover actual schemas. Confirm input quantity, units, thresholds, coordinate basis and output location with the user. Plan before executing an approved recipe. Use only explicit local textFile inputs for CLI; MCP receives text. Do not infer scientific parameters, send input data externally, start VR through AI, or overwrite artifacts. A recipe stops on error and does not roll back earlier committed steps. MCP is optional, read/plan by default, and not host-tested. Check the scientific outputs independently.
