import mongoose from "mongoose";

const pyqTestSchema  = new mongoose.Schema({
    name:{
        type:String,
        required:true
    },
    description:{
        type:String
    },
    testType:{
        type:String,
        default:"FREE"
    },
    price:{
        type:String,
        default:"0"
    },
    isActive:{
        type:Boolean,
        default:true
    },
    questions:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"testquestion"
    },
    metaTag:{
        type:String
    }
},
{
    timestamps:true
});


export const PyqTest = mongoose.models.pyqtests || mongoose.model("pyqtest",pyqTestSchema);