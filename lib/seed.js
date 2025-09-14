import { ID } from 'react-native-appwrite'
import { appwriteConfig, database, storage } from './appwrite'
import dummyData from './data'

const data = dummyData

async function clearAll(collectionId) {
  const list = await database.listDocuments(
    appwriteConfig.databaseId,
    collectionId
  )

  await Promise.all(
    list.documents.map((doc) =>
      database.deleteDocument(appwriteConfig.databaseId, collectionId, doc.$id)
    )
  )
}

async function clearStorage() {
  const list = await storage.listFiles(appwriteConfig.bucketId)

  await Promise.all(
    list.files.map((file) =>
      storage.deleteFile(appwriteConfig.bucketId, file.$id)
    )
  )
}

async function uploadImaageToStorage(imageUrl) {
  const response = await fetch(imageUrl)
  const blob = await response.blob()
  const fileObj = {
    name: imageUrl.split('/').pop() || `file-${Date.now()}.jpg`,
    type: blob.type,
    size: blob.size,
    uri: imageUrl,
  }
  const file = await storage.createFile(
    appwriteConfig.bucketId,
    ID.unique(),
    fileObj
  )

  return storage.getFileViewURL(appwriteConfig.bucketId, file.$id)
}

async function seed() {
  // 1. Clear all
  await clearAll(appwriteConfig.categoryCollectionId)
  await clearAll(appwriteConfig.customizationCollectionId)
  await clearAll(appwriteConfig.menuCollectionId)
  await clearAll(appwriteConfig.menuCustomizationCollectionId)
  await clearStorage()
  // 2. Create Category
  const categoryMap = {}

  for (const cat of data.categories) {
    const doc = await database.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.categoryCollectionId,
      ID.unique(),
      cat
    )

    categoryMap[cat.name] = doc.$id
  }
  // 3. Create Customization
  const customizationMap = {}

  for (const cus of data.customizations) {
    const doc = await database.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.customizationCollectionId,
      ID.unique(),
      {
        name: cus.name,
        price: cus.price,
        type: cus.type,
      }
    )

    customizationMap[cus.name] = doc.$id
  }
  // 4. Create Menu
  const menuMap = {}

  for (const item of data.menu) {
    const uploadedImage = await uploadImaageToStorage(item.image_url)
    const doc = await database.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.menuCollectionId,
      ID.unique(),
      {
        name: item.name,
        description: item.description,
        image_url: uploadedImage,
        price: item.price,
        rating: item.rating,
        calories: item.calories,
        protein: item.protein,
        category: categoryMap[item.category_name],
      }
    )

    menuMap[item.name] = doc.$id

    // 5. Create Menu Customization
    for (const cusName of item.customizations) {
      await database.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.menuCustomizationCollectionId,
        ID.unique(),
        {
          menu: doc.$id,
          customization: customizationMap[cusName],
        }
      )
    }
  }

  console.log('✅ Seeding complete.')
}

export default seed
