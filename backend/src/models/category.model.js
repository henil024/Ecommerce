import mongoose, {Schema} from "mongoose";

const categorySchema = new Schema({
    name: {
        type: String,
        required: [true, "Category name is required"],
        unique: true,
        trim: true,
        lowercase: true
    },

    description: {
        type: String,
        default: "",
        trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
},{ timestamps: true })

export const Category = mongoose.model("Category", categorySchema);