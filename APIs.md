http://localhost:2222/api/auth/register
http://localhost:2222/api/auth/register/seller
http://localhost:2222/api/auth/register/admin
http://localhost:2222/api/auth/login
http://localhost:2222/api/auth/logout
http://localhost:2222/api/auth/gen-new-access-token
http://localhost:2222/api/auth/reset-password
http://localhost:2222/api/auth/forget-password

http://localhost:2222/api/header

http://localhost:2222/api/banner/create-banner
http://localhost:2222/api/banner/all-banners
http://localhost:2222/api/banner
http://localhost:2222/api/banner/update-banner-content/:id
http://localhost:2222/api/banner/update-banner-image/:id
http://localhost:2222/api/banner/delete-banner/:id

http://localhost:2222/api/admin/get-all-sellers
http://localhost:2222/api/admin/get-seller/:id
http://localhost:2222/api/admin/update-seller-approval/:id
http://localhost:2222/api/admin/sellers/:id/approval
http://localhost:2222/api/admin/get-sellers
http://localhost:2222/api/admin/category/:id/approval

http://localhost:2222/api/products/create-product
http://localhost:2222/api/products
http://localhost:2222/api/products/:id/update-product-content
http://localhost:2222/api/products/:id/update-product-image
http://localhost:2222/api/products/:id/delete-product

http://localhost:2222/api/categories/create-category
http://localhost:2222/api/categories/delete-category/:id
http://localhost:2222/api/categories

http://localhost:2222/api/seller/any/:id
http://localhost:2222/api/seller/:id
http://localhost:2222/api/seller/upload-product
http://localhost:2222/api/seller/:id/products

http://localhost:2222/api/category/:id/products

http://localhost:2222/api/product/:id
http://localhost:2222/api/product/:id/delete-product
http://localhost:2222/api/product/:id/update-details

http://localhost:2222/api/user/me



<!-- ALl of these three api for the forget password with otp -->
http://localhost:2222/api/auth/forgot-password/otp
http://localhost:2222/api/auth/verify-otp
http://localhost:2222/api/auth/generate-new-password