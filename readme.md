http://localhost:2222/api/auth/register DONE
http://localhost:2222/api/auth/register/seller DONE
http://localhost:2222/api/auth/register/admin WE CAN"T WORK ON THESE
http://localhost:2222/api/auth/login DONE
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