import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { AppHeader } from '@/components/layout/AppHeader'
import { AppFooter } from '@/components/layout/AppFooter'
import type { RootOutletContext } from '@/types/navigation'

/**
 * AssetLoop workspace frame: top navigation, spacious content canvas, and consistent footer.
 */
export function RootLayout() {
  const [searchQuery, setSearchQuery] = useState('')

  const outletContext: RootOutletContext = {
    searchQuery,
    setSearchQuery,
  }

  return (
    <div className="flex min-h-svh flex-col bg-[#e6e6e6] text-[#0d0d0d]">
      <AppHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} />
      <main className="mx-auto w-full max-w-[1480px] flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 xl:px-10">
        <Outlet context={outletContext} />
      </main>
      <AppFooter />
    </div>
  )
}
