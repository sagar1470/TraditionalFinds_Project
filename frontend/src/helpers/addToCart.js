
import SummaryApi from "../common"
import { toast } from "react-toastify"
import { fetchWithAuth } from "./authToken"


const addToCart = async (e, id) => {
  e.stopPropagation()
  e?.preventDefault()


  const response = await fetchWithAuth(SummaryApi.addToCartProduct.url, {
     method: SummaryApi.addToCartProduct.method,
     headers: {
      "content-type": "application/json",
     },
     body: JSON.stringify({
      productId: id,
     })
  })
  const data = await response.json()
  if(data?.success){
    toast.success(data?.message); 
}
  if(data?.error){
    toast.error(data?.message);
  }

}

export default addToCart
