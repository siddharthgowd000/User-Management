const axios = require("axios");

const BASE_URL = "http://localhost:3000/api";

// Test data
let testManagerId = null;
let testUserId = null;

// Helper function to make API calls
async function makeRequest(method, endpoint, data = null) {
  try {
    const config = {
      method,
      url: `${BASE_URL}${endpoint}`,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (data) {
      config.data = data;
    }

    const response = await axios(config);
    return response.data;
  } catch (error) {
    if (error.response) {
      return error.response.data;
    }
    throw error;
  }
}

// Test functions
async function testGetManagers() {
  console.log("\n=== Testing Get Managers ===");
  const result = await makeRequest("GET", "/managers");
  console.log("Response:", JSON.stringify(result, null, 2));

  if (result.success && result.data.managers.length > 0) {
    testManagerId = result.data.managers[0].manager_id;
    console.log(`Using manager ID: ${testManagerId}`);
  }
  return result;
}

async function testCreateUser() {
  console.log("\n=== Testing Create User ===");

  if (!testManagerId) {
    console.log("No manager ID available, skipping create user test");
    return;
  }

  const userData = {
    full_name: "John Doe",
    mob_num: "+911234567890",
    pan_num: "ABCDE1234F",
    manager_id: testManagerId,
  };

  console.log("Creating user with data:", userData);
  const result = await makeRequest("POST", "/create_user", userData);
  console.log("Response:", JSON.stringify(result, null, 2));

  if (result.success) {
    testUserId = result.data.user_id;
    console.log(`Created user ID: ${testUserId}`);
  }
  return result;
}

async function testGetUsers() {
  console.log("\n=== Testing Get Users ===");

  // Test 1: Get all users
  console.log("\n1. Getting all users:");
  const allUsers = await makeRequest("POST", "/get_users", {});
  console.log("Response:", JSON.stringify(allUsers, null, 2));

  // Test 2: Get specific user by ID
  if (testUserId) {
    console.log("\n2. Getting user by ID:");
    const userById = await makeRequest("POST", "/get_users", {
      user_id: testUserId,
    });
    console.log("Response:", JSON.stringify(userById, null, 2));
  }

  // Test 3: Get users by manager
  if (testManagerId) {
    console.log("\n3. Getting users by manager:");
    const usersByManager = await makeRequest("POST", "/get_users", {
      manager_id: testManagerId,
    });
    console.log("Response:", JSON.stringify(usersByManager, null, 2));
  }
}

async function testUpdateUser() {
  console.log("\n=== Testing Update User ===");

  if (!testUserId) {
    console.log("No user ID available, skipping update user test");
    return;
  }

  const updateData = {
    user_ids: [testUserId],
    update_data: {
      full_name: "Jane Doe Updated",
      mob_num: "0987654321",
    },
  };

  console.log("Updating user with data:", updateData);
  const result = await makeRequest("POST", "/update_user", updateData);
  console.log("Response:", JSON.stringify(result, null, 2));
  return result;
}

async function testDeleteUser() {
  console.log("\n=== Testing Delete User ===");

  if (!testUserId) {
    console.log("No user ID available, skipping delete user test");
    return;
  }

  const deleteData = {
    user_id: testUserId,
  };

  console.log("Deleting user with data:", deleteData);
  const result = await makeRequest("POST", "/delete_user", deleteData);
  console.log("Response:", JSON.stringify(result, null, 2));
  return result;
}

async function testValidationErrors() {
  console.log("\n=== Testing Validation Errors ===");

  // Test 1: Invalid mobile number
  console.log("\n1. Testing invalid mobile number:");
  const invalidMobile = await makeRequest("POST", "/create_user", {
    full_name: "Test User",
    mob_num: "123", // Invalid
    pan_num: "ABCDE1234F",
    manager_id: testManagerId || "invalid-uuid",
  });
  console.log("Response:", JSON.stringify(invalidMobile, null, 2));

  // Test 2: Invalid PAN number
  console.log("\n2. Testing invalid PAN number:");
  const invalidPAN = await makeRequest("POST", "/create_user", {
    full_name: "Test User",
    mob_num: "1234567890",
    pan_num: "INVALID", // Invalid
    manager_id: testManagerId || "invalid-uuid",
  });
  console.log("Response:", JSON.stringify(invalidPAN, null, 2));

  // Test 3: Missing required fields
  console.log("\n3. Testing missing required fields:");
  const missingFields = await makeRequest("POST", "/create_user", {
    full_name: "Test User",
    // Missing other required fields
  });
  console.log("Response:", JSON.stringify(missingFields, null, 2));
}

async function testBulkUpdate() {
  console.log("\n=== Testing Bulk Update ===");

  if (!testManagerId) {
    console.log("No manager ID available, skipping bulk update test");
    return;
  }

  // Create multiple users first
  const usersToCreate = [
    {
      full_name: "User One",
      mob_num: "1111111111",
      pan_num: "AAAAA1111A",
      manager_id: testManagerId,
    },
    {
      full_name: "User Two",
      mob_num: "2222222222",
      pan_num: "BBBBB2222B",
      manager_id: testManagerId,
    },
  ];

  const createdUserIds = [];

  for (const userData of usersToCreate) {
    const result = await makeRequest("POST", "/create_user", userData);
    if (result.success) {
      createdUserIds.push(result.data.user_id);
    }
  }

  if (createdUserIds.length > 0) {
    console.log("Created users for bulk update:", createdUserIds);

    // Test bulk update
    const bulkUpdateData = {
      user_ids: createdUserIds,
      update_data: {
        full_name: "Bulk Updated User",
      },
    };

    console.log("Bulk updating users with data:", bulkUpdateData);
    const result = await makeRequest("POST", "/update_user", bulkUpdateData);
    console.log("Response:", JSON.stringify(result, null, 2));

    // Clean up - delete the test users
    for (const userId of createdUserIds) {
      await makeRequest("POST", "/delete_user", { user_id: userId });
    }
  }
}

// Main test runner
async function runTests() {
  console.log("🚀 Starting API Tests...");
  console.log("Make sure the server is running on http://localhost:3000");

  try {
    // Test 1: Get managers
    await testGetManagers();

    // Test 2: Create user
    await testCreateUser();

    // Test 3: Get users
    await testGetUsers();

    // Test 4: Update user
    await testUpdateUser();

    // Test 5: Bulk update
    await testBulkUpdate();

    // Test 6: Validation errors
    await testValidationErrors();

    // Test 7: Delete user (last test)
    await testDeleteUser();

    console.log("\n✅ All tests completed!");
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    if (error.code === "ECONNREFUSED") {
      console.error("Make sure the server is running on http://localhost:3000");
    }
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests();
}

module.exports = {
  runTests,
  makeRequest,
  testGetManagers,
  testCreateUser,
  testGetUsers,
  testUpdateUser,
  testDeleteUser,
  testValidationErrors,
  testBulkUpdate,
};
