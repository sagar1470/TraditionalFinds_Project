import Comment from "../models/productsComments.js";

const getCommentControllers = async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({
        message: "Product ID is required",
        success: false,
        error: true,
      });
    }

    // Just find comments without populate
    const comments = await Comment.find({ productId }).sort({ createdAt: -1 });

    res.json({
      data: comments,
      message: "Comments retrieved successfully",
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

export default getCommentControllers;
