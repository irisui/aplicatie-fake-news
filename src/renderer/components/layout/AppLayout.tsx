import React from 'react'
import { Sidebar } from './Sidebar'
import { MainArea } from './MainArea'
import { RightPanel } from './RightPanel'
import { Toast } from '../ui/Toast'

export function AppLayout() {
  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <Sidebar />
      <MainArea />
      <RightPanel />
      <Toast />
    </div>
  )
}
