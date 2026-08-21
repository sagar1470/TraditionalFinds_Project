import SummaryApi from "../common/index.js"

const fetchCategoryWiseProduct = async (category)=>{
    try {
        const response = await fetch(SummaryApi.categoryWiseProduct.url, {
            method : SummaryApi.categoryWiseProduct.method,
            headers: {
                "content-type" : "application/json"
            },
            body : JSON.stringify({
                category : category
            })
        })

        const dataResponse = await response.json()

        return dataResponse
    } catch (error) {
        console.error("Error fetching category wise product:", error)
        return { data: [] }
    }
}

export default fetchCategoryWiseProduct