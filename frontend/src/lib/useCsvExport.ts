import { useCallback, useState } from 'react'

import { downloadFile } from './download'
import type { useAction } from './useAction'

/** Saves a list as a CSV file and then says how many rows it has. `run` is that of the page, so that it shows one failure at a time. */
export function useCsvExport(run: ReturnType<typeof useAction>['run'], describe: (rowCount: number) => string) {
  const [message, setMessage] = useState<string>()

  const start = (path: string) =>
    run(
      async () => {
        setMessage(undefined)
        const { rowCount } = await downloadFile(path, 'track-my-career.csv')
        setMessage(describe(rowCount))
      },
      { title: 'CSV 파일을 만들지 못했습니다', description: '받은 파일이 없습니다.' },
    )

  return { message, clearMessage: useCallback(() => setMessage(undefined), []), start }
}
