# VinFast comparison integration

Across 45 models and 53 configurations, 1,996 of 2,176 applicable cells are resolved (91.73%). The baseline had 1,680 resolved cells (77.21%). The same field set is used for both measurements.

| Cell status | Before | After |
| --- | ---: | ---: |
| Verified | 1,669 | 1,961 |
| Confirmed absent | 11 | 35 |
| Unverified | 453 | 141 |
| Conflicting | 38 | 39 |
| Incorrectly mapped | 5 | 0 |
| Excluded as inapplicable | 97 | 97 |
| Unresolved applicable | 496 | 180 |
| Applicable with no stored value | 471 | 157 |

The scope combines existing fields, V1 and V2 candidates, and targeted primary checks for each model across its sibling trims. It includes current reference prices where applicable. The denominator excludes documented inapplicable cells. An empty cell can have conflicting candidates. A retained value can also be disputed. Neither counts as resolved.

## Integration decisions

The [audit](vinfast_spec_integration.json) records all 964 inputs with canonical keys, source references, and decisions. Of these, 289 were accepted, 445 skipped, 113 rejected, 38 flagged as conflicting, 69 excluded, five mapped and five corrected. These counts describe input records. A cell can have several sources.

- V1 supplied 234 new values. V2 supplied 56 from 55 accepted records, including separate upright and folded VF 2 cargo volumes. Targeted primary checks added 22 more values.
- Of 55 mapping reports, 49 needed no equivalent field change and one proposed combining different acceleration intervals. Five mappings were repaired across the two VF 3 turning radii, Nerio Green tailgate, Limo Green mirrors and DRGNFly charge time. The latter still has conflicting durations.
- The five corrections cover VF 8 Eco driver seat, new VF 8 suspension, VF 7 Eco mirrors, and Evo Lite Neo dimensions and wheelbase. Original values and page references are in the audit. Prices were preserved.
- VF 5 Green has 55 of 72 cells resolved, Rasad 36 of 44 and Sadie 37 of 44. Remaining gaps include scooter charging conditions and VF 5 Green commercial warranty. The EBus configuration is kept separate from other EB 6 specifications.

The [remaining research list](vinfast_remaining_missing_specs.json) covers 141 unverified and 39 conflicted cells. Some accepted data relies on secondary sources. Only targeted claims were independently checked against primary documents. The 95% target would require 72 more resolutions at this scope.

## Reproduction

Run `node scripts/integrate-specs.cjs V1.json V2.json` from the repository root with the supplied datasets. Running `node scripts/integrate-specs.cjs` alone replays the normalized inputs stored in the audit. Run `node tests/spec-integration.cjs` to check the runtime data against both reports.
