import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { ScavengerClient } from '@/api/client'
import { WasteTransfer } from '@/api/types'
import { useContract } from '@/context/ContractContext'
import { cacheKeys } from '@/lib/cacheKeys'
import { networkConfig } from '@/lib/stellar'

export function useTransferHistory(wasteId: number | bigint | undefined) {
  const { config } = useContract()

  const { data, isLoading, isError } = useQuery<WasteTransfer[]>({
    queryKey: cacheKeys.transferHistory(wasteId?.toString()),
    queryFn: async () => {
      const client = new ScavengerClient({
        rpcUrl: config.rpcUrl,
        networkPassphrase: networkConfig.networkPassphrase,
        contractId: config.contractId
      })
      return client.getWasteTransferHistory(BigInt(wasteId as number))
    },
    enabled: wasteId !== undefined
  })

  const history = useMemo<WasteTransfer[]>(() => data ?? [], [data])

  return useMemo(
    () => ({
      history,
      isLoading,
      isError
    }),
    [history, isLoading, isError]
  )
}
