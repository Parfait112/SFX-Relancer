import { NextResponse } from 'next/server'
import { getUsers } from '../../../actions/users'

export async function GET(): Promise<NextResponse> {
  const users = await getUsers()
  return NextResponse.json(users)
}
