import { useEffect, useState } from 'react'
 
declare global {
    interface Window {
        loadPyodide: (opts?: any) => Promise<any>
    }
}
 
export function usePyodide() {
    const [pyodide, setPyodide] = useState<any | null>(null)
 
    useEffect(() => {
        if (pyodide) return
        ;(async () => {
        const inst = await window.loadPyodide({
            stdout: console.log,
            stderr: console.error,
        })
        await inst.loadPackage('micropip')
        setPyodide(inst)
        })()
    }, [pyodide])
 
    return pyodide
}