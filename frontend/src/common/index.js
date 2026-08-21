
/* Hardcoding localhost meant a production build called the developer's own
   machine. Configurable now, with the old value as the fallback so nothing
   changes locally if REACT_APP_BACKEND_URL is unset.
   Note REACT_APP_* values are compiled into the public bundle — fine for a URL,
   never for a secret. */
const backendDomain = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000"

const SummaryApi = {
     Signup: {
          url: `${backendDomain}/api/signup`,
          method: "post"
     },
     SignIn: {
          url: `${backendDomain}/api/signin`,
          method: "post"
     },
     current_user: {
          url: `${backendDomain}/api/user-details`,
          method: "get"
     },
     logout: {
          url: `${backendDomain}/api/logout`,
          method: "get"
     },
     AllUser: {
          url: `${backendDomain}/api/all-user`,
          method: "get"
     },
     updateUser: {
          url: `${backendDomain}/api/update-user`,
          method: "post"
     },
     uploadProduct: {
          url: `${backendDomain}/api/upload-product`,
          method: "post"
     },
     allProduct: {
          url: `${backendDomain}/api/get-product`,
          method: "get"
     },
     updateProduct: {
          url: `${backendDomain}/api/update-product`,
          method: "post"
     },
     categoryProduct: {
          url: `${backendDomain}/api/get-categoryProduct`,
          method: "get"
     },
     categoryWiseProduct: {
          url: `${backendDomain}/api/category-product`,
          method: "post"
     },
     productDetails: {
          url: `${backendDomain}/api/product-details`,
          method: "post"
     },
     addToCartProduct: {
          url: `${backendDomain}/api/add-to-cart`,
          method: "post"
     },
     addToCartProductCount: {
          url: `${backendDomain}/api/count-cart-product`,
          method: "get"
     },
     DisplayingAddedCartProduct: {
          url: `${backendDomain}/api/display-added-cart-product`,
          method: "get"
     },
     UpdateCartProduct: {
          url: `${backendDomain}/api/update-add-to-cart`,
          method: "post"
     },
     // Empties the whole cart in one request rather than one call per row
     ClearCart: {
          url: `${backendDomain}/api/clear-cart`,
          method: "post"
     },
     DeleteCartProduct: {
          url: `${backendDomain}/api/delete-add-to-cart-product`,
          method: "post"
     },
     SearchProduct: {
          url: `${backendDomain}/api/search`,
          method: "get"
     },
     filterProduct: {
          url: `${backendDomain}/api/filter-product`,
          method: "post"
     },
     payment: {
          url: `${backendDomain}/api/checkout`,
          method: "post"
     },
     order: {
          url: `${backendDomain}/api/order-list`,
          method: "get"
     },
     AllOrder: {
          url: `${backendDomain}/api/all-order`,
          method: "get"
     },
     OrderRequest: {
          url: `${backendDomain}/api/order-request`,
          method: "post"
     },

     // The caller's most recent unpaid order request, so the cart can restore the
     // delivery step after a refresh instead of asking for it again
     PendingOrderRequest: {
          url: `${backendDomain}/api/pending-order-request`,
          method: "get"
     },
     // Records the order once Stripe redirects back to /success
     ConfirmOrder: {
          url: `${backendDomain}/api/confirm-order`,
          method: "post"
     },
     UserOrder: {
          url: `${backendDomain}/api/myorder`,
          method: "get"
     },
     AllUserOrderRequest: {
          url: `${backendDomain}/api/all-order-request`,
          method: "get"
     },
     ForgetPassword: {
          url: `${backendDomain}/api/forget-password`,
          method: "post"
     },
     AddComment: {
          url: `${backendDomain}/api/add-comment`,
          method: "post"
     },
     GetComment: {
          url: `${backendDomain}/api/get-comment`,
          method: "post"
     },
}

export default SummaryApi