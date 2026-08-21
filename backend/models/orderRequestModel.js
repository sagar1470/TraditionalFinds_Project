import mongoose from "mongoose"

const orderRequestSchema = new mongoose.Schema({
    BuyerName:{
      type: String
    },

    BuyerEmail: {
        type: String
    },

    userId: {
      type: String
    },

    address: {
      type: String
    },

    orderQty: {
      type: Number
    },
    
    TotalPrice: {
      type: Number
    },
    
    phone_no: {
       type: Number
    },

    BuyerCity: {
      type: String,
      default: "",
    },

    orderDetails: {
      type: Array,
      default: []
    },

    /* --- Payment linkage -----------------------------------------------------
     * An order request is created when the customer submits delivery details,
     * which is *before* payment. Nothing used to record whether that request was
     * ever paid, and nothing tied it to the `order` document the Stripe webhook
     * writes — so the admin "Order requests" list mixed paid and unpaid orders
     * together, and "My orders" had no real status to show.
     *
     * `pending` is the default because that is exactly what a fresh request is.
     * Queries that look for unpaid requests use { paymentStatus: { $ne: "paid" } }
     * rather than { paymentStatus: "pending" }, so requests created before this
     * field existed (and therefore have no value for it) still count as unpaid.
     * -------------------------------------------------------------------------*/
    paymentStatus: {
      type: String,
      enum: ["pending", "paid"],
      default: "pending",
      index: true,
    },

    // Set as soon as a Checkout Session is created, so a request can be matched
    // back to its payment even if the customer abandons Stripe and returns later.
    stripeSessionId: {
      type: String,
      default: "",
    },

    paymentId: {
      type: String,
      default: "",
    },

    paidAt: {
      type: Date,
      default: null,
    },

    // The `order` document created on successful payment.
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "order",
      default: null,
    }

}, {timestamps: true})

const orderRequestModel = mongoose.model("orderRequest", orderRequestSchema);

export default orderRequestModel 