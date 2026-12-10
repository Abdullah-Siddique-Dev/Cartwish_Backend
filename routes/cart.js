import express from "express";
import Cart from "../models/cart";
import Product from "../models/product";
const router = express.Router();

router.post("/:productId",authMiddleware, async(req, res)=>{
    const {quantity}=req.body;
    const productId=req.params.productId;
    const userId=req.user._id;

    if(productId || !quantity){
        return res.status(400).json(message:"Missing required fields!")
    }

    // check if the product exists

    const product= await Product.findById(productId)
    if(!product){
        return res.status(404).json({
            message:"Product not found!"
        })

        if(product.stock<quantity){
            return res.status(400).json({
                message:"Stock is not enough!"
            });
        }

        // Find the user's cart

        let cart= await Cart.findONe({
            user:userId
        })
        if(!cart){
            cart= new Cart({
                user:userId,
                products:[],
                totalProducts:0,
                totalCartPrice:0
            })
        }
    }


    //check if the product is ready in the cart
    
    const existingProductIndex= cart.products.findIndex((product)=>
    product.productId.toString()=== productId.toString());

    if(existingProductIndex!==-1){

        if(cart.products[existingProductIndex].quantity+quantity>=product.stock){
            return res.status(400).json({message:"Stock is not enough"})
        }
        cart.products[existingProductIndex].quantity+=quantity
    }
    else{
    cart.products.push({
        productId:productId,
        quantity:quantity,
        title: product.title,
        price:product.price,
        image:product.images[0],
        
    });

    }

    cart.totalProducts= cart.products.reduce((total, product)=>{

        return total= product.quantity

    }, 0)

    cart.totalCartPrice= cart.products.reduce((total, product)=>{


        return total + product.price *product.quantity
    }, 0)

    await cart.save()

    res.status(200).json({
        message:"Product added to cart successfully!", cart:cart
    });

})


router.get('/', async (req, res)=>{
    const cart= await Cart.findOne({ user:req.user._id});
    if(!cart){
        return res.status(404).json({
            message:"User cart is empty!"
        });
    }
    res.json(cart);
})


//increase the product  quantity
router.patch("/decrease:productId", authMiddleware, async(req, res)=>{
   

   
    const productId=req.params.productId

    const product = await Product.findById(productId);

     if(!product){
        return res.status(404).json({
            message:"Product not found!"
        })
    }
    //find the current user cart

    const cart = await Cart.findOne({user:req.user._id})
    if(!cart){
        return res.status(404).json({message:"Cart not found!"})
    }

    //find the product in the products array

   const index= cart.products.findIndex((product)=>product.productId.toString()===productId)


   if(index==-1){
    return res.status(404).json({message:"product not found in cart"})
   }

   if(cart.products[index].quantity===product.stock){
    return res.status(400).json({
        message:"Product run out of stock , can't increase product by one!"
    })
   }
    // increase the prodcut quantity

    cart.products[index].quantity +=1

    // update totalProducts & totalCartPrice

    cart.totalProducts +=1
    cart.totalCartPrice+=product.price;

    // save the udpated cat

    await cart.save()

    res.json({message: "Product quantity increase successfully!", cart:cart})

})

//decrease the product  quantity

router.patch("/increase:productId", authMiddleware, async(req, res)=>{
   
    
   
    const productId=req.params.productId

    const product = await Product.findById(productId);

     if(!product){
        return res.status(404).json({
            message:"Product not found!"
        })
    }
    //find the current user cart

    const cart = await Cart.findOne({user:req.user._id})
    if(!cart){
        return res.status(404).json({message:"Cart not found!"})
    }

    //find the product in the products array

   const index= cart.products.findIndex((product)=>product.productId.toString()===productId)


   if(index==-1){
    return res.status(404).json({message:"product not found in cart"})
   }

   //check condition for quantity one

   if(cart.products[index].quantity>1){

    //decrease the product quantity
    cart.products[index].quantity-=1;
   }
   else{

    //remove complete product object

    cart.products.splice(index, 1);

   }


    // decrease the prodcut quantity

    cart.products[index].quantity -=1

    // update totalProducts & totalCartPrice

    cart.totalProducts -=1
    cart.totalCartPrice-=product.price;
    // save the udpated cat

    await cart.save();

    res.json({message: "Product quantity decrease successfully!", cart:cart})

});


router.patch("/remove/:productId", authMiddleware, async(req, res)=>{


    const productId=req.params.productId

    const product = await Product.findById(productId);

     if(!product){
        return res.status(404).json({
            message:"Product not found!"
        })
    }
    //find the current user cart

    const cart = await Cart.findOne({user:req.user._id})
    if(!cart){
        return res.status(404).json({message:"Cart not found!"})
    }

    //find the product in the products array

   const index= cart.products.findIndex((product)=>product.productId.toString()===productId)


   if(index==-1){
    return res.status(404).json({message:"product not found in cart"})
   }


   if(cart.products.length=== 1 && cart.products[index].productId=== productId){
    await Cart.findByIdAndDelete(cart._id)
    return res.json({message:"Cart removed successfully!"});
   }

   cart.totalProducts-=cart.products[index].quantity
   cart.totalCartPrice -= cart.products[index].quantity*cart.products[index]. price
   cart.products.splice(index,1);

   await cart.save()

   res.json({message:"[Product remove successfully ", cart:cart})

})
export default router;