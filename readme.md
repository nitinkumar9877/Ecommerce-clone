http://localhost:2222/api/auth/register 
http://localhost:2222/api/auth/register/seller 
http://localhost:2222/api/auth/register/admin WE CAN"T WORK ON THESE
http://localhost:2222/api/auth/login 
http://localhost:2222/api/auth/logout
http://localhost:2222/api/auth/gen-new-access-token
http://localhost:2222/api/auth/reset-password
<!-- Currently forget password api is not completed --> http://localhost:2222/api/auth/forget-password  
http://localhost:2222/api/header  <!-- post --> 
http://localhost:2222/api/header  <!-- Get --> 
http://localhost:2222/api/banner/create-banner  ![alt text](image.png) 
http://localhost:2222/api/banner/all-banners <!-- get only for admin--> 
http://localhost:2222/api/banner  <!-- GET --> 
http://localhost:2222/api/banner/update-banner-content/:id  <!-- update banner details only not image --> 
http://localhost:2222/api/banner/update-banner-image/:id  <!-- update banner image only --> 
http://localhost:2222/api/banner/delete-banner/:id                                          
http://localhost:2222/api/admin/get-all-sellers  <!-- get By all --> 
http://localhost:2222/api/admin/get-seller/:id  <!-- get By Admin only --> 
http://localhost:2222/api/admin/update-seller-approval/:id <!-- patch and api for Admin only--> 
http://localhost:2222/api/products/create-product  ![alt text](image-1.png)  
http://localhost:2222/api/categories/create-category  <!-- create new category by admin only --> 
http://localhost:2222/api/categories/delete-category/:id  <!-- delete category by admin only --> 
http://localhost:2222/api/categories  <!-- Get all categories by all --> 
http://localhost:2222/api/products   <!-- Get all products by all --> 
http://localhost:2222/api/seller/any/:id <!-- Any kind of seller will fetch doesn't matter isApprove true or false but it can access by the admin and seller owner only --> 
http://localhost:2222/api/seller/:id  <!-- only approve and active seller id fetch --> DONE
http://localhost:2222/api/products/:id/update-product-content <!-- only owner can do this operation but never update image-->
http://localhost:2222/api/products/:id/update-product-image <!-- only owner can do this operation but update image only-->
http://localhost:2222/api/products/:id/delete-product <!-- only owner can do this operation-->


http://localhost:2222/api/user/me <!-- Get -->
http://localhost:2222/api/admin/sellers/:id/approval
http://localhost:2222/api/admin/get-sellers
http://localhost:2222/api/admin/get-sellers  <!-- Get -->
http://localhost:2222/api/admin/category/:id/approval 
http://localhost:2222/api/seller/upload-product
http://localhost:2222/api/seller/:id/products <!-- seller id --> <!-- Get -->
http://localhost:2222/api/category/:id/products <!-- category id --> <!-- Get -->
http://localhost:2222/api/product/:id <!-- product id --> <!-- Get -->
<!-- Not complete yet --> http://localhost:2222/api/product/:id/delete-product <!-- Delete --> <!-- Seller or admin both can delete the product--> <!-- productId -->
http://localhost:2222/api/product/:id/update-details <!-- patch --> <!-- product id --> <!-- description, price, stock, category all require -->