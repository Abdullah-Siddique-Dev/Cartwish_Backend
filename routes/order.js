router.post("/paypal/create-order", authMiddleware, async(req, res)=>{
    const token = await getAccessToken();

    const response = await axios.post(`${paypal.baseUrl}/v2/checkout/orders`, {
        intent: "CAPTURE",
        purchase_units: [
            {
                amount: {
                    currency_code: "USD",
                    value: "100.00"
                }
            }
        ]
    }, {
        headers: {
            "Content-Type":"application/json",
            Authorization: `Bearer ${token}`
        }
    });

    res.json(
        {
            approvalUrl:response.data.links.find((link)=>link.rel==="approve").href

   });
});

router.post("/paypal/capture-order", async(res,res)=>{
    const orderId=req.body
    if(!orderId){
        return res.status(400).json({message:"Please provide order id!"})
    }

    const token = await getAccessToken()
    const response= axios.post(`${paypal.baseUrl}/v2/checkout/orders/${orderId}/capture`, {},{

        headers:{
            "Content-Type":"application/json",
            Authorization:`Bearer ${token}`
        }

    })

    res.json({
        status:response.data.status;
    })
})

export default router;
