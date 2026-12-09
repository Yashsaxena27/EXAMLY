import * as analyticsService from '../services/analyticsService.js';

export async function getAdminAnalyticsOverview(_req, res, next) {
  try {
    const data = await analyticsService.getAdminAnalyticsOverview();
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getAdminCategoryAnalytics(_req, res, next) {
  try {
    const data = await analyticsService.getAdminCategoryAnalytics();
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getAdminAttemptAnalytics(req, res, next) {
  try {
    const { page, limit, status } = req.query;
    const data = await analyticsService.getAdminAttemptAnalytics({
      page,
      limit,
      status,
    });
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getStudentAnalytics(req, res, next) {
  try {
    const data = await analyticsService.getStudentPerformanceAnalytics(
      req.user._id
    );
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}

export async function getAdminStudents(req, res, next) {
  try {
    const { page, limit, search } = req.query;
    const data = await analyticsService.getAdminStudents({
      page,
      limit,
      search,
    });
    return res.status(200).json(data);
  } catch (error) {
    return next(error);
  }
}
