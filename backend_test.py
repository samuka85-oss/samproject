import requests
import sys
import json
from datetime import datetime
import uuid

class JamlySpaceAPITester:
    def __init__(self, base_url="https://jamlyspace.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user_data = {
            "username": f"testuser_{datetime.now().strftime('%H%M%S')}",
            "email": f"test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "display_name": "Test User",
            "favorite_genres": ["Rock", "Electronic", "Hip Hop"],
            "favorite_artists": ["The Beatles", "Daft Punk"],
            "bio": "Testing the Y2K vibes!"
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    if isinstance(response_data, dict) and len(str(response_data)) < 500:
                        print(f"   Response: {response_data}")
                    elif isinstance(response_data, list):
                        print(f"   Response: List with {len(response_data)} items")
                except:
                    print(f"   Response: {response.text[:200]}...")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")

            return success, response.json() if response.text else {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health endpoint"""
        success, response = self.run_test(
            "Health Check",
            "GET",
            "api/health",
            200
        )
        return success

    def test_get_genres(self):
        """Test genres endpoint"""
        success, response = self.run_test(
            "Get Genres",
            "GET", 
            "api/genres",
            200
        )
        if success and isinstance(response, list) and len(response) > 0:
            print(f"   Found {len(response)} genres")
            return True
        return False

    def test_register(self):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "api/register",
            200,
            data=self.test_user_data
        )
        if success and 'access_token' in response and 'user' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            print(f"   Registered user ID: {self.user_id}")
            return True
        return False

    def test_login(self):
        """Test user login"""
        login_data = {
            "username": self.test_user_data["username"],
            "password": self.test_user_data["password"]
        }
        success, response = self.run_test(
            "User Login",
            "POST",
            "api/login",
            200,
            data=login_data
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            return True
        return False

    def test_get_me(self):
        """Test get current user info"""
        success, response = self.run_test(
            "Get Current User",
            "GET",
            "api/me",
            200
        )
        if success and 'username' in response:
            print(f"   Current user: {response['username']}")
            return True
        return False

    def test_get_user_profile(self):
        """Test get user profile"""
        if not self.user_id:
            print("❌ No user ID available for profile test")
            return False
            
        success, response = self.run_test(
            "Get User Profile",
            "GET",
            f"api/user/{self.user_id}",
            200
        )
        if success and 'username' in response:
            print(f"   Profile user: {response['username']}")
            return True
        return False

    def test_create_post(self):
        """Test creating a post"""
        post_data = {
            "content": "Testing the Y2K vibes! 🎵 This is a test post from the API tester.",
            "music_mention": "Daft Punk - One More Time",
            "genre": "Electronic"
        }
        success, response = self.run_test(
            "Create Post",
            "POST",
            "api/posts",
            200,
            data=post_data
        )
        if success and 'id' in response:
            self.test_post_id = response['id']
            print(f"   Created post ID: {self.test_post_id}")
            return True
        return False

    def test_get_feed(self):
        """Test getting the feed"""
        success, response = self.run_test(
            "Get Feed",
            "GET",
            "api/feed",
            200
        )
        if success and isinstance(response, list):
            print(f"   Feed has {len(response)} posts")
            return True
        return False

    def test_get_feed_with_genre_filter(self):
        """Test getting feed with genre filter"""
        success, response = self.run_test(
            "Get Feed with Genre Filter",
            "GET",
            "api/feed?genre=Electronic",
            200
        )
        if success and isinstance(response, list):
            print(f"   Electronic genre feed has {len(response)} posts")
            return True
        return False

    def test_get_user_posts(self):
        """Test getting user posts"""
        if not self.user_id:
            print("❌ No user ID available for user posts test")
            return False
            
        success, response = self.run_test(
            "Get User Posts",
            "GET",
            f"api/user/{self.user_id}/posts",
            200
        )
        if success and isinstance(response, list):
            print(f"   User has {len(response)} posts")
            return True
        return False

    def test_create_recado(self):
        """Test creating a recado (message)"""
        if not self.user_id:
            print("❌ No user ID available for recado test")
            return False
            
        recado_data = {
            "to_user_id": self.user_id,
            "message": "Hey! This is a test recado from the API tester. Y2K vibes! ✨"
        }
        success, response = self.run_test(
            "Create Recado",
            "POST",
            "api/recados",
            200,
            data=recado_data
        )
        if success and 'id' in response:
            print(f"   Created recado ID: {response['id']}")
            return True
        return False

    def test_get_user_recados(self):
        """Test getting user recados"""
        if not self.user_id:
            print("❌ No user ID available for recados test")
            return False
            
        success, response = self.run_test(
            "Get User Recados",
            "GET",
            f"api/user/{self.user_id}/recados",
            200
        )
        if success and isinstance(response, list):
            print(f"   User has {len(response)} recados")
            return True
        return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        invalid_login = {
            "username": "nonexistent_user",
            "password": "wrong_password"
        }
        success, response = self.run_test(
            "Invalid Login",
            "POST",
            "api/login",
            401,
            data=invalid_login
        )
        return success

    def test_unauthorized_access(self):
        """Test accessing protected endpoint without token"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Access",
            "GET",
            "api/me",
            401
        )
        
        # Restore token
        self.token = temp_token
        return success

def main():
    print("🚀 Starting Jamly.space API Tests")
    print("=" * 50)
    
    tester = JamlySpaceAPITester()
    
    # Test sequence
    tests = [
        ("Health Check", tester.test_health_check),
        ("Get Genres", tester.test_get_genres),
        ("User Registration", tester.test_register),
        ("Get Current User", tester.test_get_me),
        ("Get User Profile", tester.test_get_user_profile),
        ("Create Post", tester.test_create_post),
        ("Get Feed", tester.test_get_feed),
        ("Get Feed with Genre Filter", tester.test_get_feed_with_genre_filter),
        ("Get User Posts", tester.test_get_user_posts),
        ("Create Recado", tester.test_create_recado),
        ("Get User Recados", tester.test_get_user_recados),
        ("User Login", tester.test_login),
        ("Invalid Login", tester.test_invalid_login),
        ("Unauthorized Access", tester.test_unauthorized_access),
    ]
    
    failed_tests = []
    
    for test_name, test_func in tests:
        try:
            if not test_func():
                failed_tests.append(test_name)
        except Exception as e:
            print(f"❌ {test_name} - Exception: {str(e)}")
            failed_tests.append(test_name)
    
    # Print results
    print("\n" + "=" * 50)
    print("📊 TEST RESULTS")
    print("=" * 50)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {len(failed_tests)}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n✅ All tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())