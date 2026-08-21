import Comment from "../models/productsComments.js";
import userModel from "../models/userModel.js";

const addCommentController = async (req, res) => {
  try {
    const { content, productId } = req.body;
    const currentUser = req?.userId;

    /* Validate before the lookup. The old order read `userDetails.name` first and
       logged it twice, so an empty comment still cost a query — and a deleted
       account holding a valid token threw a TypeError on the null user, surfacing
       as a 500 rather than a clear response. */
    if (!content || !productId) {
      return res.status(400).json({
        message: "Content and Product ID are required",
        success: false,
        error: true,
      });
    }

    const userDetails = await userModel.findById(currentUser).select("name profilePic role")

    if (!userDetails) {
      return res.status(401).json({
        message: "Please sign in again to comment.",
        success: false,
        error: true,
      });
    }

    const commentWriter = userDetails.name;

    const newComment = new Comment({
      content,
      productId,
      createdBy: commentWriter, // Assuming createdBy should be the user's name
      profilePic: userDetails.profilePic, // Assuming you want to store the user's profile picture
      role: userDetails.role, // Assuming you want to store the user's role
    });

    const savedComment = await newComment.save();

    res.json({
      data: savedComment,
      message: "Comment added successfully",
      success: true,
      error: false,
    });

  } catch (err) {
    res.status(500).json({
      message: err.message || err,
      error: true,
      success: false,
    });
  }
}
export default addCommentController;