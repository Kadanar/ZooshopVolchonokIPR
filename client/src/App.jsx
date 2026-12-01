import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import HomePage from './pages/HomePage'
import CatalogPage from './pages/CatalogPage'
import ProductPage from './pages/ProductPage'
import ProductFormPage from './pages/ProductFormPage'
import CategoriesPage from './pages/CategoriesPage'
import SuppliersPage from './pages/SuppliersPage'
import SupplierPage from './pages/SupplierPage'
import SalesPage from './pages/SalesPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import CabinetPage from './pages/CabinetPage'
import NotFoundPage from './pages/NotFoundPage'

// Все страницы — только на React, переключение через панель навигации (react-router)
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="catalog/new" element={<RequireAuth><ProductFormPage /></RequireAuth>} />
        <Route path="catalog/:id" element={<ProductPage />} />
        <Route path="catalog/:id/edit" element={<RequireAuth><ProductFormPage /></RequireAuth>} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="suppliers" element={<RequireAuth><SuppliersPage /></RequireAuth>} />
        <Route path="suppliers/:id" element={<RequireAuth><SupplierPage /></RequireAuth>} />
        <Route path="sales" element={<RequireAuth><SalesPage /></RequireAuth>} />
        <Route path="cabinet" element={<RequireAuth><CabinetPage /></RequireAuth>} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
