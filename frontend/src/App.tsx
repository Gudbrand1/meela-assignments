import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { FormPage } from './pages/FormPage'
import { StartPage } from './pages/StartPage'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<StartPage />} />
        <Route path="/form/:id" element={<FormPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
