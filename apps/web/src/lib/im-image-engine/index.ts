// src/lib/im-image-engine/index.ts
//
// ─────────────────────────────────────────────────────────────────────────
// IndoniseaMade Central Image Processing Engine — barrel export.
//
// Everything listing code (RSC pages, client components, server actions)
// needs to consume approved product imagery is re-exported here. Downstream
// code should import from `@/lib/im-image-engine` — never deeper paths —
// so the library's file layout can evolve without breaking 50+ call sites.
//
// Phase 1 exports: types, storage path helpers, audit helpers.
// Phase 2+ will add: quality grader, pipeline runner, provider adapters.
// ─────────────────────────────────────────────────────────────────────────

export type {
  // Primitive aliases
  ImProcessedImageId,
  ImProcessedVersionId,
  ImIsoTimestamp,
  ImPixelDimensions,
  // Honesty label
  ImImageBasis,
  // Grading
  ImGradeAxis,
  ImGradeOverall,
  ImQualityGrade,
  // Edit history
  ImEditOp,
  // Versions
  ImVersionDimensions,
  ImVersionUrls,
  ImProcessedVersion,
  // Originals + top-level record
  ImOriginalImage,
  ImProcessedImage,
  // Pipeline
  ImPipelineStage,
  ImPipelineRequest,
  ImPipelineResult,
} from './types';

export {
  IM_IMAGE_ENGINE_THUMBNAIL_WARNING_PX,
  IM_IMAGE_GRADER_VERSION,
} from './types';

export {
  // Storage roots
  IM_IMAGE_ENGINE_ORIGINALS_ROOT,
  IM_IMAGE_ENGINE_PROCESSED_ROOT,
  IM_IMAGE_ENGINE_FS_PUBLIC_DIR,
  IM_IMAGE_ENGINE_FS_ORIGINALS_DIR,
  IM_IMAGE_ENGINE_FS_PROCESSED_DIR,
  // Id helpers
  makeProcessedImageId,
  makeVersionId,
  parseVersionOrdinal,
  nextVersionId,
  // URL builders
  originalPublicUrl,
  processedVersionDirUrl,
  processedVersionUrls,
  // Filesystem path builders
  originalFsPath,
  processedVersionFsDir,
  processedVersionFsPaths,
} from './storage';

export {
  nowIso,
  makeEditOp,
  appendEditOp,
  appendEditOpToGroup,
  flattenGroupHistory,
} from './audit';

export type {
  ImListingImageSource,
  ImApprovedImage,
} from './consumers';

export {
  pickApprovedVersion,
  approvedImageForGroup,
  getApprovedImageUrls,
  getApprovedImages,
  getApprovedHeroImage,
} from './consumers';

export {
  gradeImage,
  rollupOverall,
  gradeResolution,
  gradeEdgeQuality,
  gradeSubjectCompleteness,
  gradeBackgroundCleanliness,
  gradeBlurPixelation,
  gradeProductVisibility,
  buildSubjectMask,
} from './quality-grader';

export type {
  ImRgbaBuffer,
  ImGraderInput,
  ImSubjectMask,
} from './quality-grader';

export type {
  ImImageGroupRef,
  ImStorageAdapter,
} from './storage-adapter';

export {
  setStorageAdapter,
  getStorageAdapter,
  groupIdFor,
} from './storage-adapter';

export {
  createLocalFsAdapter,
  configureLocalFsAdapterFromCwd,
} from './storage-local-fs';
