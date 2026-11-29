import mongoose from "mongoose";

const videoFolderSchema = new mongoose.Schema({
    folderName:{
        type:String,
        required:true
    },
    isSubFolder:{
        type:Boolean,
        default:false
    },
    subFolderName:{
        type:String
    },
    content:{
        type:String,
    }
},{
    timestamps:true
});

export const VideoFolder = mongoose.models.videofolders || mongoose.model("videofolder",videoFolderSchema);

