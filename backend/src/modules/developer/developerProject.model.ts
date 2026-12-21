import mongoose, { Schema, type Document } from "mongoose";

export interface IDeveloperProject extends Document {
  name: string;
  slug: string;
  description?: string;
  status: "planned" | "active" | "on_hold" | "completed" | "archived";
  ownerId: string;
  startDate?: Date;
  targetDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const developerProjectSchema = new Schema<IDeveloperProject>(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 1000 },
    status: {
      type: String,
      enum: ["planned", "active", "on_hold", "completed", "archived"],
      default: "active",
      index: true,
    },
    ownerId: { type: String, required: true, trim: true },
    startDate: { type: Date },
    targetDate: { type: Date },
  },
  { timestamps: true },
);

export const DeveloperProjectModel: mongoose.Model<IDeveloperProject> =
  (mongoose.models.DeveloperProject as mongoose.Model<IDeveloperProject>) ||
  mongoose.model<IDeveloperProject>("DeveloperProject", developerProjectSchema, "developerProjects");
