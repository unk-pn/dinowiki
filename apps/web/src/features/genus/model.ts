import type {
  GenusContext,
  GenusDetail,
  PaleoLanguage,
  VocabularyResponse,
} from '@dinowiki/contracts';
export interface RecordData {
  data: GenusDetail;
  context: GenusContext | undefined;
  locale: PaleoLanguage;
  vocabulary: VocabularyResponse | undefined;
}
