import mongoose from "mongoose";

const OsmSearchJobSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["running", "complete", "failed", "cancelled"],
      default: "running",
    },
    placeName: { type: String, default: null },
    city: { type: String, default: null },
    region: { type: String, default: null },
    country: { type: String, default: null },
    countryCode: { type: String, default: null },
    businessTypeId: { type: String, required: true },
    businessTypeLabel: { type: String, default: null },
    bbox: {
      south: Number,
      west: Number,
      north: Number,
      east: Number,
    },
    tiles: [
      {
        south: Number,
        west: Number,
        north: Number,
        east: Number,
      },
    ],
    filterSets: { type: Array, default: [] },
    tileIndex: { type: Number, default: 0 },
    filterIndex: { type: Number, default: 0 },
    chunkSize: { type: Number, default: 2 },
    chunkAttempts: { type: Number, default: 0 },
    totalSteps: { type: Number, default: 0 },
    completedSteps: { type: Number, default: 0 },
    rawCount: { type: Number, default: 0 },
    matchedCount: { type: Number, default: 0 },
    skippedChunks: { type: Number, default: 0 },
    lastError: { type: String, default: null },
    error: { type: String, default: null },
    searchArea: {
      kmLat: Number,
      kmLon: Number,
      tileCount: Number,
      expandedFromPoint: Boolean,
      expandedToDistrict: Boolean,
      districtLabel: String,
    },
  },
  { timestamps: true }
);

OsmSearchJobSchema.index({ status: 1, createdAt: -1 });

// Next.js HMR can keep a stale compiled model that drops newly added fields.
const MODEL = "OsmSearchJob";
if (mongoose.models[MODEL]) {
  delete mongoose.models[MODEL];
  if (mongoose.connection?.models?.[MODEL]) {
    delete mongoose.connection.models[MODEL];
  }
}

export default mongoose.model(MODEL, OsmSearchJobSchema);
