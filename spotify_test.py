import requests
import sys
import json
from datetime import datetime

class SpotifyAPITester:
    def __init__(self, base_url="https://jamlyspace.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        
        # Create a test user first
        self.test_user_data = {
            "username": f"spotify_test_{datetime.now().strftime('%H%M%S')}",
            "email": f"spotify_test_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "TestPass123!",
            "display_name": "Spotify Test User",
            "favorite_genres": ["Electronic", "Pop"],
            "favorite_artists": ["Daft Punk", "The Weeknd"],
            "bio": "Testing Spotify integration!"
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)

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

    def setup_user(self):
        """Create and login test user"""
        print("🔧 Setting up test user...")
        
        # Register user
        success, response = self.run_test(
            "Register Test User",
            "POST",
            "api/register",
            200,
            data=self.test_user_data
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"   ✅ Test user created and logged in")
            return True
        return False

    def test_spotify_auth_login(self):
        """Test Spotify auth login endpoint"""
        success, response = self.run_test(
            "Spotify Auth Login",
            "GET",
            "api/spotify/auth/login",
            200
        )
        if success and 'auth_url' in response:
            print(f"   Auth URL received (length: {len(response['auth_url'])})")
            return True
        return False

    def test_spotify_user_profile_without_connection(self):
        """Test Spotify user profile without connection (should fail)"""
        success, response = self.run_test(
            "Spotify User Profile (No Connection)",
            "GET",
            "api/spotify/user/profile",
            401
        )
        return success

    def test_spotify_search_without_connection(self):
        """Test Spotify search without connection (should fail)"""
        success, response = self.run_test(
            "Spotify Search (No Connection)",
            "GET",
            "api/spotify/search",
            401,
            params={"q": "daft punk", "limit": 10}
        )
        return success

    def test_spotify_play_without_connection(self):
        """Test Spotify play without connection (should fail)"""
        success, response = self.run_test(
            "Spotify Play (No Connection)",
            "POST",
            "api/spotify/play",
            401,
            data={"track_uri": "spotify:track:4uLU6hMCjMI75M1A2tKUQC"}
        )
        return success

    def test_spotify_pause_without_connection(self):
        """Test Spotify pause without connection (should fail)"""
        success, response = self.run_test(
            "Spotify Pause (No Connection)",
            "POST",
            "api/spotify/pause",
            401
        )
        return success

    def test_spotify_playback_state_without_connection(self):
        """Test Spotify playback state without connection (should fail)"""
        success, response = self.run_test(
            "Spotify Playback State (No Connection)",
            "GET",
            "api/spotify/playback/state",
            401
        )
        return success

    def test_create_post_with_spotify_data(self):
        """Test creating a post with Spotify track data"""
        post_data = {
            "content": "Testing Spotify integration! 🎵",
            "music_mention": "Daft Punk - One More Time",
            "genre": "Electronic",
            "spotify_track_id": "4uLU6hMCjMI75M1A2tKUQC",
            "spotify_track_uri": "spotify:track:4uLU6hMCjMI75M1A2tKUQC"
        }
        success, response = self.run_test(
            "Create Post with Spotify Data",
            "POST",
            "api/posts",
            200,
            data=post_data
        )
        if success and 'spotify_track_id' in response and response['spotify_track_id']:
            print(f"   Post created with Spotify track: {response['spotify_track_id']}")
            return True
        return False

def main():
    print("🎵 Starting Jamly.space Spotify API Tests")
    print("=" * 60)
    
    tester = SpotifyAPITester()
    
    # Setup test user first
    if not tester.setup_user():
        print("❌ Failed to setup test user. Exiting.")
        return 1
    
    # Test sequence
    tests = [
        ("Spotify Auth Login", tester.test_spotify_auth_login),
        ("Spotify User Profile (No Connection)", tester.test_spotify_user_profile_without_connection),
        ("Spotify Search (No Connection)", tester.test_spotify_search_without_connection),
        ("Spotify Play (No Connection)", tester.test_spotify_play_without_connection),
        ("Spotify Pause (No Connection)", tester.test_spotify_pause_without_connection),
        ("Spotify Playback State (No Connection)", tester.test_spotify_playback_state_without_connection),
        ("Create Post with Spotify Data", tester.test_create_post_with_spotify_data),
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
    print("\n" + "=" * 60)
    print("📊 SPOTIFY API TEST RESULTS")
    print("=" * 60)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {len(failed_tests)}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests:")
        for test in failed_tests:
            print(f"   - {test}")
    else:
        print(f"\n✅ All Spotify tests passed!")
    
    return 0 if len(failed_tests) == 0 else 1

if __name__ == "__main__":
    sys.exit(main())