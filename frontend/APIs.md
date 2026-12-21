http://localhost:2222/api/auth/register DONE
http://localhost:2222/api/auth/register/seller DONE
http://localhost:2222/api/auth/register/admin DONE
http://localhost:2222/api/auth/login DONE
http://localhost:2222/api/auth/logout DONE
http://localhost:2222/api/auth/gen-new-access-token DONE
http://localhost:2222/api/auth/reset-password
http://localhost:2222/api/auth/me
<!-- ALl of these three api for the forget password with otp --> DONE
http://localhost:2222/api/auth/send-otp DONE
http://localhost:2222/api/auth/verify-otp DONE
http://localhost:2222/api/auth/generate-new-password DONE

post http://localhost:2222/api/header DONE <!-- admin only -->
Get http://localhost:2222/api/header DONE <!-- for all but we mainly use for home page header design -->

http://localhost:2222/api/banner/create-banner <!-- by admin only --> <!-- post -->
http://localhost:2222/api/banner/all-banners <!-- by admin only --> <!-- get -->
http://localhost:2222/api/banner/update-banner-content/:id DONE <!-- by admin only --> <!-- patch -->
http://localhost:2222/api/banner/update-banner-image/:id DONE <!-- by admin only --> <!-- patch -->
http://localhost:2222/api/banner/delete-banner/:id DONE <!-- by admin only --> <!-- delete -->
http://localhost:2222/api/banner <!-- get by all but we will use these for the home page only because it will return only active banners --> <!-- get -->

http://localhost:2222/api/categories/create-category DONE ADMIN
http://localhost:2222/api/categories/delete-category/:id DONE Admin
http://localhost:2222/api/categories DONE and ALSO PENDING AnyOne
http://localhost:2222/api/categories/all-product-by-category/:categoryId <!-- for seller account owner only -->
http://localhost:2222/api/categories/product-by-category/:categoryId <!-- anyone can use because it will return only active products -->

http://localhost:2222/api/products/create-product DONE <!-- create by seller only -->
http://localhost:2222/api/products DONE for homepage and shop page
http://localhost:2222/api/products/:id/update-product-content DONE <!-- by seller only -->
http://localhost:2222/api/products/:id/update-product-image DONE <!-- by seller only -->
http://localhost:2222/api/products/:id/delete-product DONE Seller only

http://localhost:2222/api/seller/any/:id  <!-- get by seller account owner or admin only -->
http://localhost:2222/api/seller/:id  <!-- get by anyine and it fetch the seller profile -->
http://localhost:2222/api/seller/products  <!-- seller get their own products -->
http://localhost:2222/api/seller/product/toggal-activation/:id  <!-- only seller change change the activation of the products -->
http://localhost:2222/api/seller/active-products/:userId  <!-- only active products is fetching and it is use by anyone -->

http://localhost:2222/api/admin/get-all-sellers admin only
http://localhost:2222/api/admin/get-seller/:id only admin or seller account owner can access these
http://localhost:2222/api/admin/update-seller-approval/:id By admin only

http://localhost:2222/api/products/:id  <!-- for customer it will return only active product and approve and active seller product -->
http://localhost:2222/api/wishlist/isProductInWishList/:id <!-- use login customer and :id is product id -->
http://localhost:2222/api/wishlist/getAll <!-- fetch the wishlist product by the login customer and return only those product which is active and their seller is active and approved  -->
