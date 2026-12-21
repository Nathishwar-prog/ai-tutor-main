import axios from "axios";

export async function hasAchievement(achievementType) {
  try {
    const response = await axios.get("/api/achievements");
    const achievements = response.data;
    
    return achievements.some(achievement => 
      achievement.achievementType === achievementType
    );
  } catch (error) {
    console.error("Error checking achievements:", error);
    return false;
  }
}

/**
 * Get user's total achievement points
 * @returns {Promise<number>} - Total points from all achievements
 */
export async function getTotalAchievementPoints() {
  try {
    const response = await axios.get("/api/achievements");
    const achievements = response.data;
    
    return achievements.reduce((total, achievement) => 
      total + (achievement.points || 0), 0
    );
  } catch (error) {
    console.error("Error calculating achievement points:", error);
    return 0;
  }
}
