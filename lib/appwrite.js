import {
  Account,
  Avatars,
  Client,
  Databases,
  ID,
  Query,
  Storage,
} from 'react-native-appwrite'

export const appwriteConfig = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID,
  platform: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_NAME,
  databaseId: '68c5855100071e5c7d9a',
  bucketId: '68c659170034ebca85dd',
  userCollectionId: 'user',
  categoryCollectionId: 'category',
  menuCollectionId: 'menu',
  customizationCollectionId: 'customization',
  menuCustomizationCollectionId: 'menucustomization',
}

export const client = new Client()

client
  .setEndpoint(appwriteConfig.endpoint)
  .setProject(appwriteConfig.projectId)
  .setPlatform(appwriteConfig.platform)

export const account = new Account(client)
export const database = new Databases(client)
export const storage = new Storage(client)

const avatars = new Avatars(client)

export const createUser = async ({ email, password, name }) => {
  try {
    const newAccount = await account.create(ID.unique(), email, password, name)

    if (!newAccount) throw Error

    await signIn({ email, password })

    const avatarUrl = avatars.getInitialsURL(name)

    return await database.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.userCollectionId,
      ID.unique(),
      {
        accountId: newAccount.$id,
        email,
        name,
        avatar: avatarUrl,
      }
    )
  } catch (error) {
    throw new Error(error)
  }
}

export const signIn = async ({ email, password }) => {
  try {
    const session = await account.createEmailPasswordSession(email, password)
  } catch (error) {
    throw new Error(error)
  }
}

export const getCurrentUser = async () => {
  try {
    const currentAccount = await account.get()

    if (!currentAccount) throw Error

    const currentUser = await database.listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.userCollectionId,
      [Query.equal('accountId', currentAccount.$id)]
    )

    if (!currentUser) throw Error

    return currentUser.documents[0]
  } catch (error) {
    console.error(error)
    throw new Error(error)
  }
}

export const getMenu = async ({ category, query }) => {
  try {
    const queries = []

    if (category) queries.push(Query.equal('category', category))
    if (query) queries.push(Query.search('name', query))

    const menus = await database.listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.menuCollectionId,
      queries
    )

    return menus.documents
  } catch (error) {
    throw new Error(error)
  }
}

export const getCategories = async () => {
  try {
    const categories = await database.listDocuments(
      appwriteConfig.databaseId,
      appwriteConfig.categoryCollectionId
    )

    return categories.documents
  } catch (error) {
    throw new Error(error)
  }
}
