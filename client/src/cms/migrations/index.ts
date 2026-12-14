import * as migration_20261105_212538_initial_payload from './20261105_212538_initial_payload';
import * as migration_20261123_224340_cms_collections from './20261123_224340_cms_collections';
import * as migration_20261125_230544_review_fixes from './20261125_230544_review_fixes';
import * as migration_20261126_202409_home_sections from './20261126_202409_home_sections';
import * as migration_20261202_022152_academics_sections from './20261202_022152_academics_sections';
import * as migration_20261202_035500_consolidate_page_content from './20261202_035500_consolidate_page_content';
import * as migration_20261203_215433_archive_sequence_state from './20261203_215433_archive_sequence_state';
import * as migration_20261205_150000_academics_dates from './20261205_150000_academics_dates';
import * as migration_20261212_025811_remove_proofs from './20261212_025811_remove_proofs';
import * as migration_20261214_170000_retire_page_relationships from './20261214_170000_retire_page_relationships';

export const migrations = [
  {
    up: migration_20261105_212538_initial_payload.up,
    down: migration_20261105_212538_initial_payload.down,
    name: '20261105_212538_initial_payload',
  },
  {
    up: migration_20261123_224340_cms_collections.up,
    down: migration_20261123_224340_cms_collections.down,
    name: '20261123_224340_cms_collections',
  },
  {
    up: migration_20261125_230544_review_fixes.up,
    down: migration_20261125_230544_review_fixes.down,
    name: '20261125_230544_review_fixes',
  },
  {
    up: migration_20261126_202409_home_sections.up,
    down: migration_20261126_202409_home_sections.down,
    name: '20261126_202409_home_sections',
  },
  {
    up: migration_20261202_022152_academics_sections.up,
    down: migration_20261202_022152_academics_sections.down,
    name: '20261202_022152_academics_sections',
  },
  {
    up: migration_20261202_035500_consolidate_page_content.up,
    down: migration_20261202_035500_consolidate_page_content.down,
    name: '20261202_035500_consolidate_page_content',
  },
  {
    up: migration_20261203_215433_archive_sequence_state.up,
    down: migration_20261203_215433_archive_sequence_state.down,
    name: '20261203_215433_archive_sequence_state',
  },
  {
    up: migration_20261205_150000_academics_dates.up,
    down: migration_20261205_150000_academics_dates.down,
    name: '20261205_150000_academics_dates',
  },
  {
    up: migration_20261212_025811_remove_proofs.up,
    down: migration_20261212_025811_remove_proofs.down,
    name: '20261212_025811_remove_proofs',
  },
  {
    up: migration_20261214_170000_retire_page_relationships.up,
    down: migration_20261214_170000_retire_page_relationships.down,
    name: '20261214_170000_retire_page_relationships',
  },
];
