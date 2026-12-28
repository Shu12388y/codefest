import mongoose from "mongoose";

const noteFolderSchema = new mongoose.Schema(
  {
    folderName: {
      type: String,
      required: true,
    },
    hasFolder: {
      type: Boolean,
      default: false,
    },
    subfolderName: {
      type: String,
    },
  },
  {
    timestamps: true,
  },
);

const notesSchema = new mongoose.Schema({
    folderName:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"notesfolder"
    },
    pdfLink:{
        type:String,
        required:true
    }
},{
    timestamps:true
});



export const NotesFolder =
  mongoose.models.notesfolder || mongoose.model("notesfolder", noteFolderSchema);

export const Notes =
  mongoose.models.note || mongoose.model("note", notesSchema);
