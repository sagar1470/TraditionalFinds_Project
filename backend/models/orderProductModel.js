import mongoose from "mongoose";


const orderSchema = new mongoose.Schema({
    productDetails : {
        type : Array,
        default : []
    },
    email : {
        type : String,
        default : ""
    },
    userId : {
        type : String,
        default : ""
    },
    customerName : {
        type : String,
        default : ""
    },
    paymentDetails : {
        paymentId : {
            type : String,
            default : ""
        },
        payment_method_type : [],
        payment_status : {
            type : String,
            default : ""
        }
    },
    shipping_options : [],
    totalAmount : {
        type : Number,
        default : 0
    },

    /* The Stripe Checkout Session this order was created from.
     *
     * This is what makes fulfilment idempotent. Two things can now fulfil a
     * payment — the webhook and the /confirm-order call the success page makes —
     * and Stripe itself retries webhook deliveries. Upserting on a unique
     * sessionId means all of those collapse into one order row instead of
     * producing duplicates in payment history.
     *
     * `sparse` matters: without it, every order saved before this field existed
     * would count as sessionId: null and the second one would violate the unique
     * index. Sparse indexes skip documents that lack the field entirely. */
    sessionId : {
        type : String,
        unique : true,
        sparse : true,
    },

    // Back-reference to the delivery details the customer filled in pre-payment
    orderRequestId : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'orderRequest',
        default : null,
    }
},{
    timestamps : true
})

const orderProductModel = mongoose.model('order',orderSchema)

export default orderProductModel;