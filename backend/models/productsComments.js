import mongoose from 'mongoose'

const commentSchema = new mongoose.Schema({
    content: {
        type: String,
        required: true,
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "product"
    },
    createdBy: {
        type: String,

    },
    role: {
        type: String,
    }, 
    profilePic: {
        type: String,
    },
}, { timestamps: true });

const Comment = mongoose.model("Comment", commentSchema);

export default Comment;